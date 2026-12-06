import "server-only";

import { isAuthRetryableFetchError, type User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";

import { isSupabaseConfigured } from "~/lib/supabase/env";
import { createClient } from "~/lib/supabase/server";

import { checkIsAdmin } from "./is-admin";

type Client = Awaited<ReturnType<typeof createClient>>;

export type AdminSession =
  | { state: "unconfigured" }
  | { state: "signed-out" }
  | { state: "forbidden"; user: User }
  | { state: "admin"; user: User; supabase: Client };

/**
 * Who is making this request? Validates the session with Supabase Auth (getUser, not getSession) and
 * checks admin membership in public.admin_users, the same table the RLS policies use.
 */
export const getAdminSession = cache(async (): Promise<AdminSession> => {
  if (!isSupabaseConfigured) return { state: "unconfigured" };

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  // A network failure is not the same as being signed out: surface it so the error page can offer a retry.
  if (userError && isAuthRetryableFetchError(userError)) throw new Error("Could not reach Supabase Auth.");
  if (userError || !user) return { state: "signed-out" };

  const { isAdmin, error } = await checkIsAdmin(supabase, user.id);
  if (error) throw new Error(`Could not check admin access: ${error.message}`);

  return isAdmin ? { state: "admin", user, supabase } : { state: "forbidden", user };
});

/** For admin pages: returns the admin session or redirects to the login page. */
export async function requireAdminPage() {
  const session = await getAdminSession();
  if (session.state === "signed-out") redirect("/admin/login");
  return session;
}
