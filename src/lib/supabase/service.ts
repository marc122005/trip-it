import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { PaymentsConfig } from "~/lib/payments/config";

import type { Database } from "./database.types";

/**
 * Client with the Supabase SECRET key: bypasses RLS. Used only by the payment server code
 * (booking actions and the Paymob webhook), never by pages that render content, never in the browser.
 */
export function createServiceClient(config: Pick<PaymentsConfig, "supabaseUrl" | "supabaseSecretKey">) {
  return createClient<Database>(config.supabaseUrl, config.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
