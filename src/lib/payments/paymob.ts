import "server-only";

import { PAYMOB_API_BASE, type PaymentsConfig } from "./config";

/**
 * Paymob Intention API (v1) + Unified Checkout (redirect).
 * https://developers.paymob.com/paymob-docs/developers/intention-apis/create-intention
 * https://developers.paymob.com/paymob-docs/developers/checkout-experiences/unified-checkout-redirection
 */

export type IntentionInput = {
  reference: string; // our unique payment reference -> special_reference -> order.merchant_order_id
  amountCents: number;
  currency: "EGP";
  itemName: string;
  customer: { name: string; email: string; phone: string };
  notificationUrl: string; // server-to-server webhook (the only source of truth)
  redirectionUrl: string; // where the customer's browser lands afterwards (display only)
};

export type Intention = { id: string; clientSecret: string };

export class PaymobError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "PaymobError";
  }
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  const first = parts[0] ?? "Customer";
  const last = parts.slice(1).join(" ") || first;
  return { first, last };
}

export async function createIntention(config: PaymentsConfig, input: IntentionInput): Promise<Intention> {
  const { first, last } = splitName(input.customer.name);
  const body = {
    amount: input.amountCents,
    currency: input.currency,
    payment_methods: [config.integrationId],
    items: [{ name: input.itemName.slice(0, 50), amount: input.amountCents, quantity: 1 }],
    billing_data: {
      first_name: first,
      last_name: last,
      email: input.customer.email,
      phone_number: input.customer.phone,
      // Not collected for trip bookings; Paymob accepts placeholder values for these.
      apartment: "NA",
      floor: "NA",
      street: "NA",
      building: "NA",
      city: "NA",
      state: "NA",
      country: "EG",
    },
    special_reference: input.reference,
    notification_url: input.notificationUrl,
    redirection_url: input.redirectionUrl,
  };

  let res: Response;
  try {
    res = await fetch(`${PAYMOB_API_BASE}/v1/intention/`, {
      method: "POST",
      headers: { Authorization: `Token ${config.secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    throw new PaymobError(`Paymob unreachable: ${error instanceof Error ? error.message : String(error)}`);
  }

  const json = (await res.json().catch(() => null)) as { id?: unknown; client_secret?: unknown } | null;
  if (!res.ok || !json || typeof json.client_secret !== "string" || typeof json.id !== "string") {
    // Log Paymob's validation message (it never contains card data) to help with setup errors.
    console.error("[paymob] create intention failed", res.status, JSON.stringify(json)?.slice(0, 500));
    throw new PaymobError("Paymob rejected the payment request.", res.status);
  }

  return { id: json.id, clientSecret: json.client_secret };
}

export function unifiedCheckoutUrl(config: PaymentsConfig, clientSecret: string) {
  const url = new URL("/unifiedcheckout/", PAYMOB_API_BASE);
  url.searchParams.set("publicKey", config.publicKey);
  url.searchParams.set("clientSecret", clientSecret);
  return url.toString();
}
