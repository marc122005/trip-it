import "server-only";

import { supabaseEnv } from "~/lib/supabase/env";

/**
 * Server-only payment settings (never NEXT_PUBLIC_*, so Next.js never ships them to the browser).
 * If anything is missing, online payment is switched off and the booking page says so.
 */

export const PAYMOB_API_BASE = "https://accept.paymob.com";

export type PaymentsConfig = {
  secretKey: string;
  publicKey: string;
  hmacSecret: string;
  integrationId: number;
  appUrl: string;
  supabaseUrl: string;
  supabaseSecretKey: string;
};

const read = (name: string) => process.env[name]?.trim() || undefined;

function originOf(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    return u.protocol === "https:" || local ? u.origin : undefined;
  } catch {
    return undefined;
  }
}

let cached: PaymentsConfig | null | undefined;

export function getPaymentsConfig(): PaymentsConfig | null {
  if (cached !== undefined) return cached;

  const secretKey = read("PAYMOB_SECRET_KEY");
  const publicKey = read("PAYMOB_PUBLIC_KEY");
  const hmacSecret = read("PAYMOB_HMAC_SECRET");
  const integrationId = Number(read("PAYMOB_INTEGRATION_ID"));
  const appUrl = originOf(read("APP_URL"));
  const supabaseSecretKey = read("SUPABASE_SECRET_KEY");

  const missing = [
    !secretKey && "PAYMOB_SECRET_KEY",
    !publicKey && "PAYMOB_PUBLIC_KEY",
    !hmacSecret && "PAYMOB_HMAC_SECRET",
    !(Number.isSafeInteger(integrationId) && integrationId > 0) && "PAYMOB_INTEGRATION_ID",
    !appUrl && "APP_URL",
    !supabaseSecretKey && "SUPABASE_SECRET_KEY",
    !supabaseEnv && "NEXT_PUBLIC_SUPABASE_URL",
  ].filter(Boolean);

  if (missing.length > 0 || !supabaseEnv) {
    console.warn(`[payments] Online payment is off. Missing or invalid: ${missing.join(", ")}`);
    cached = null;
    return cached;
  }

  cached = {
    secretKey: secretKey!,
    publicKey: publicKey!,
    hmacSecret: hmacSecret!,
    integrationId,
    appUrl: appUrl!,
    supabaseUrl: supabaseEnv.url,
    supabaseSecretKey: supabaseSecretKey!,
  };
  return cached;
}
