"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Browser client (singleton). Used only in the admin UI, e.g. to read the session for uploads. */
export function createClient() {
  const { url, key } = requireSupabaseEnv();
  client ??= createBrowserClient<Database>(url, key);
  return client;
}
