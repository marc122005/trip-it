import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "~/lib/supabase/database.types";

/**
 * Is this user an admin? Reads their own row in public.admin_users (RLS lets a signed-in user see only
 * their own row). The database policies use private.is_admin(), which checks the same table.
 */
export async function checkIsAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
  return { isAdmin: Boolean(data), error };
}
