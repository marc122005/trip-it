import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { getPaymentsConfig } from "~/lib/payments/config";
import { verifyTransactionHmac } from "~/lib/payments/hmac";
import { createServiceClient } from "~/lib/supabase/service";

/**
 * Paymob "Transaction Processed" callback (server-to-server POST, JSON body, ?hmac=<sha512 hex>).
 * This is the ONLY place a payment or booking becomes paid. The customer's redirect back to the site
 * is never trusted.
 *
 * Order of checks: HMAC -> shape -> integration -> state -> (in one DB transaction) reference, amount,
 * currency, idempotency. Anything that fails a check changes nothing.
 *
 * Responses: 2xx tells Paymob to stop retrying. Only a temporary failure on our side (database down)
 * returns 5xx so Paymob retries; the DB function makes retries safe.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

const transactionSchema = z.object({
  id: z.number().int().positive(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.string(),
  success: z.boolean(),
  pending: z.boolean(),
  is_refunded: z.boolean().optional(),
  is_voided: z.boolean().optional(),
  integration_id: z.number().int(),
  order: z.object({
    id: z.number().int(),
    merchant_order_id: z.string().nullish(),
  }),
  data: z.object({ message: z.string().nullish() }).partial().nullish(),
});

const REFERENCE_RE = /^TRIPIT-[A-Za-z0-9-]{8,64}$/;

const ok = (result: string) => NextResponse.json({ received: true, result });

export async function POST(request: NextRequest) {
  const config = getPaymentsConfig();
  if (!config) return NextResponse.json({ error: "payments not configured" }, { status: 503 });

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "payload too large" }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const envelope = body as { type?: unknown; obj?: unknown } | null;
  // Card-token (TOKEN) and other callback types are not used by this integration.
  if (!envelope || envelope.type !== "TRANSACTION" || typeof envelope.obj !== "object" || envelope.obj === null) {
    return ok("ignored_type");
  }

  // 1. Authenticity first: nothing below runs for an unsigned or tampered callback.
  const hmac = request.nextUrl.searchParams.get("hmac");
  if (!verifyTransactionHmac(envelope.obj, hmac, config.hmacSecret)) {
    console.warn("[paymob webhook] rejected: invalid HMAC");
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  // 2. Shape.
  const parsed = transactionSchema.safeParse(envelope.obj);
  if (!parsed.success) {
    console.error("[paymob webhook] signed but unexpected payload:", parsed.error.issues.slice(0, 5));
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }
  const tx = parsed.data;
  const reference = tx.order.merchant_order_id ?? "";
  const log = { transaction: tx.id, order: tx.order.id, reference };

  // 3. Must be our integration and one of our references.
  if (tx.integration_id !== config.integrationId) {
    console.warn("[paymob webhook] ignored: other integration", { ...log, integration: tx.integration_id });
    return ok("ignored_integration");
  }
  if (!REFERENCE_RE.test(reference)) {
    console.warn("[paymob webhook] ignored: no Tripit reference", log);
    return ok("ignored_reference");
  }

  // 4. Only final outcomes of a payment change state. Pending -> wait for the final callback.
  //    Refunds/voids are handled manually in the Paymob dashboard (they also arrive with success=true).
  if (tx.pending) return ok("ignored_pending");
  if (tx.is_refunded || tx.is_voided) {
    console.warn("[paymob webhook] refund/void received; not applied automatically", log);
    return ok("ignored_refund_or_void");
  }

  // 5. Reference, amount, currency and idempotency are checked atomically in the database.
  const db = createServiceClient(config);
  const { data: result, error } = await db.rpc("apply_paymob_transaction", {
    p_reference: reference,
    p_transaction_id: tx.id,
    p_order_id: tx.order.id,
    p_amount_cents: tx.amount_cents,
    p_currency: tx.currency,
    p_success: tx.success,
    p_failure_reason: tx.success ? null : (tx.data?.message ?? "Declined"),
  });

  if (error) {
    // 23505 = the transaction id is already stored (a concurrent duplicate): treat as processed.
    if (error.code === "23505") return ok("duplicate");
    console.error("[paymob webhook] database error, Paymob will retry:", error.message, log);
    return NextResponse.json({ error: "temporary failure" }, { status: 500 });
  }

  switch (result) {
    case "paid":
    case "failed":
      console.info(`[paymob webhook] payment ${result}`, log);
      break;
    case "duplicate":
      break;
    case "not_found":
      console.warn("[paymob webhook] unknown payment reference", log);
      break;
    case "mismatch":
      console.error("[paymob webhook] AMOUNT/CURRENCY MISMATCH, not applied", {
        ...log,
        amount_cents: tx.amount_cents,
        currency: tx.currency,
      });
      break;
  }
  return ok(result ?? "unknown");
}
