import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paymob transaction callback HMAC (Transaction Processed Callback, POST JSON).
 * The values of these 20 fields of `obj`, in this exact order, are concatenated with no separator and signed
 * with HMAC-SHA512 using the HMAC secret from the Paymob dashboard. The hex digest arrives as `?hmac=`.
 * null/undefined -> "", booleans -> "true"/"false", numbers as-is.
 * https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
 *
 * Kept free of "server-only" so it can be unit tested with plain Node.
 */
export const TRANSACTION_HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

function valueAt(obj: unknown, path: string): unknown {
  let current: unknown = obj;
  for (const segment of path.split(".")) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function stringify(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return ""; // never expected for these fields; don't sign "[object Object]"
  return String(value);
}

export function transactionHmacString(obj: unknown): string {
  return TRANSACTION_HMAC_FIELDS.map((field) => stringify(valueAt(obj, field))).join("");
}

export function computeTransactionHmac(obj: unknown, secret: string): string {
  return createHmac("sha512", secret).update(transactionHmacString(obj), "utf8").digest("hex");
}

/** Constant-time comparison of the received hex HMAC with the one we compute. */
export function verifyTransactionHmac(obj: unknown, receivedHmac: string | null | undefined, secret: string): boolean {
  if (!receivedHmac || !secret) return false;
  const received = receivedHmac.trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(received)) return false;
  const expected = Buffer.from(computeTransactionHmac(obj, secret), "hex");
  const given = Buffer.from(received, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}
