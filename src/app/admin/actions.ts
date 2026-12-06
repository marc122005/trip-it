"use server";

import { isAuthRetryableFetchError, type AuthError, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { getAdminSession } from "~/lib/admin/auth";
import { checkIsAdmin } from "~/lib/admin/is-admin";
import { fieldsForRow, getResource, RESOURCES, type Resource } from "~/lib/admin/resources";
import { isValidRowId, validateForm } from "~/lib/admin/validation";
import { isSupabaseConfigured } from "~/lib/supabase/env";
import { createClient } from "~/lib/supabase/server";
import { parseStorageUrl } from "~/lib/storage";

/**
 * Actions never call redirect() or revalidate during the request: a response that carries a re-rendered
 * page intermittently leaves the client stuck in a pending state (Next.js 15.5 / React 19). The client
 * navigates itself after a success, and cache revalidation runs in after() (see refresh()).
 */
export type ActionResult =
  | { status: "success"; message: string; id?: string; redirectTo?: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

const fail = (message: string, fieldErrors?: Record<string, string>): ActionResult => ({
  status: "error",
  message,
  fieldErrors,
});

/** Every write re-checks the caller on the server. RLS (private.is_admin()) enforces the same rule in the database. */
async function adminClient() {
  const session = await getAdminSession();
  if (session.state === "admin") return { ok: true as const, db: session.supabase as unknown as SupabaseClient };
  if (session.state === "signed-out") return { ok: false as const, result: fail("Your session has ended. Sign in again.") };
  if (session.state === "unconfigured") return { ok: false as const, result: fail("Supabase is not configured.") };
  return { ok: false as const, result: fail("This account does not have admin access.") };
}

function describeDbError(error: PostgrestError, resource: Resource): ActionResult {
  console.error(`[admin] ${resource.table}:`, error);
  switch (error.code) {
    case "23505":
      return fail(`Another ${resource.singular} already uses one of these values (e.g. the same name or slug).`);
    case "23514": {
      // Postgres names column checks "<table>_<column>_check": point the editor at that field.
      const constraint = /constraint "([a-z0-9_]+)"/.exec(error.message)?.[1] ?? "";
      const column = constraint.replace(`${resource.table}_`, "").replace(/_check$/, "");
      if (resource.fields.some((f) => f.name === column)) {
        return fail("Check the highlighted fields.", { [column]: "This value is not allowed." });
      }
      return fail("Some values are not allowed. Check the fields and try again.");
    }
    case "23502": {
      const column = /column "([a-z0-9_]+)"/.exec(error.message)?.[1] ?? "";
      if (resource.fields.some((f) => f.name === column)) return fail("Check the highlighted fields.", { [column]: "Required." });
      return fail("A required value is missing.");
    }
    case "22P02":
    case "22007":
    case "22008":
      return fail("Some values are not allowed. Check the fields and try again.");
    case "42501":
      return fail("You do not have permission to make this change.");
    case "PGRST116":
      return fail(`This ${resource.singular} no longer exists, or you cannot edit it.`);
    default:
      return fail("The database could not save this change. Try again in a moment.");
  }
}

function mediaUrls(resource: Resource, rowId: string | null, row: Record<string, unknown> | null) {
  if (!row) return new Set<string>();
  const urls = fieldsForRow(resource, rowId).flatMap((f) => {
    if (f.type === "media") return typeof row[f.name] === "string" ? [row[f.name] as string] : [];
    if (f.type === "media-list") return Array.isArray(row[f.name]) ? (row[f.name] as string[]) : [];
    return [];
  });
  return new Set(urls);
}

/** Deletes files from our buckets that a save or delete stopped using. Failures are logged, not fatal. */
async function removeStoredFiles(db: SupabaseClient, urls: Iterable<string>) {
  const byBucket = new Map<string, string[]>();
  for (const url of urls) {
    const parsed = parseStorageUrl(url);
    if (parsed) byBucket.set(parsed.bucket, [...(byBucket.get(parsed.bucket) ?? []), parsed.path]);
  }
  await Promise.all(
    [...byBucket].map(async ([bucket, paths]) => {
      const { error } = await db.storage.from(bucket).remove(paths);
      if (error) console.error(`[admin] could not remove ${paths.join(", ")} from ${bucket}:`, error);
    }),
  );
}

/**
 * Invalidates the public page's cached content for this resource.
 *
 * Runs in after(), once the action's response has been sent. Calling revalidateTag() during the action
 * makes Next.js re-render the current admin page into the response, and applying that tree on the client
 * intermittently never completes (Next.js 15.5 / React 19: the form's pending state stays stuck). The
 * revalidation itself is unchanged and still happens on the server within this request.
 * Admin pages are dynamic and fetch fresh data on every navigation, so they need no revalidation.
 */
function refresh(resource: Resource) {
  after(() => {
    revalidateTag(resource.tag);
    revalidatePath("/");
  });
}

const mediaColumns = (resource: Resource, rowId: string | null) =>
  fieldsForRow(resource, rowId)
    .filter((f) => f.type === "media" || f.type === "media-list")
    .map((f) => f.name);

/**
 * Create (id = null) or update a row of any admin resource.
 * Input is validated against the resource config; the id is checked against the resource's id format.
 */
export async function saveResource(resourceKey: string, id: string | null, formData: FormData): Promise<ActionResult> {
  const resource = getResource(resourceKey);
  if (!resource) return fail("Unknown content type.");
  if (id === null && resource.mode !== "collection") return fail(`New ${resource.singular} entries cannot be added.`);
  if (id !== null && !isValidRowId(resource, id)) return fail(`Unknown ${resource.singular}.`);

  const auth = await adminClient();
  if (!auth.ok) return auth.result;
  const { db } = auth;

  const parsed = validateForm(resource, id, formData);
  if (!parsed.ok) return fail("Check the highlighted fields.", parsed.fieldErrors);

  try {
    const cols = mediaColumns(resource, id);
    let previous: Record<string, unknown> | null = null;
    if (id !== null && cols.length > 0) {
      const { data, error } = await db.from(resource.table).select(cols.join(",")).eq(resource.idColumn, id).maybeSingle();
      if (error) return describeDbError(error, resource);
      previous = data as Record<string, unknown> | null;
    }

    const query =
      id === null
        ? db.from(resource.table).insert(parsed.values)
        : db.from(resource.table).update(parsed.values).eq(resource.idColumn, id);
    const { data, error } = await query.select(resource.idColumn).single();
    if (error) return describeDbError(error, resource);

    // Clean up files this save replaced or removed.
    const kept = mediaUrls(resource, id, parsed.values);
    const dropped = [...mediaUrls(resource, id, previous)].filter((u) => !kept.has(u));
    if (dropped.length > 0) await removeUnreferenced(db, dropped);

    refresh(resource);
    const savedId = String((data as unknown as Record<string, unknown>)[resource.idColumn]);
    return id === null
      ? { status: "success", message: `${capitalize(resource.singular)} added.`, id: savedId }
      : { status: "success", message: "Saved. The site is updated." };
  } catch (error) {
    console.error(`[admin] save ${resource.table}:`, error);
    return fail("Could not reach the database. Check your connection and try again.");
  }
}

export async function deleteResource(resourceKey: string, id: string): Promise<ActionResult> {
  const resource = getResource(resourceKey);
  if (!resource) return fail("Unknown content type.");
  if (resource.mode !== "collection") return fail(`${capitalize(resource.singular)} entries cannot be deleted.`);
  if (!isValidRowId(resource, id)) return fail(`Unknown ${resource.singular}.`);

  const auth = await adminClient();
  if (!auth.ok) return auth.result;
  const { db } = auth;

  try {
    const cols = mediaColumns(resource, null);
    const { data, error } = await db
      .from(resource.table)
      .delete()
      .eq(resource.idColumn, id)
      .select([resource.idColumn, ...cols].join(","))
      .maybeSingle();
    if (error) return describeDbError(error, resource);
    if (!data) return fail(`This ${resource.singular} no longer exists, or you cannot delete it.`);

    await removeUnreferenced(db, mediaUrls(resource, null, data as unknown as Record<string, unknown>));
    refresh(resource);
    return { status: "success", message: `${capitalize(resource.singular)} deleted.` };
  } catch (error) {
    console.error(`[admin] delete ${resource.table}:`, error);
    return fail("Could not reach the database. Check your connection and try again.");
  }
}

/** Removes files uploaded during an edit that was then replaced before saving (best effort). */
export async function discardUploads(urls: string[]): Promise<void> {
  const auth = await adminClient();
  if (!auth.ok || !Array.isArray(urls)) return;
  await removeUnreferenced(auth.db, urls.filter((u) => typeof u === "string").slice(0, 10));
}

/** Removes stored files unless some saved row still uses them (the same file can be reused in several places). */
async function removeUnreferenced(db: SupabaseClient, urls: Iterable<string>) {
  const candidates = [...new Set(urls)].filter((u) => parseStorageUrl(u));
  if (candidates.length === 0) return;
  try {
    const referenced = await findReferencedUrls(db, candidates);
    await removeStoredFiles(db, candidates.filter((u) => !referenced.has(u)));
  } catch (error) {
    console.error("[admin] file cleanup skipped:", error);
  }
}

async function findReferencedUrls(db: SupabaseClient, urls: string[]) {
  const found = new Set<string>();
  if (urls.length === 0) return found;
  await Promise.all(
    Object.values(RESOURCES).flatMap((r) =>
      r.fields
        .filter((f) => f.type === "media" || f.type === "media-list")
        .map(async (f) => {
          const q = db.from(r.table).select(f.name);
          const { data, error } = f.type === "media-list" ? await q.overlaps(f.name, urls) : await q.in(f.name, urls);
          // If we cannot tell whether a file is in use, keep it.
          if (error) throw error;
          for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
            const v = row[f.name];
            for (const u of Array.isArray(v) ? v : [v]) if (typeof u === "string") found.add(u);
          }
        }),
    ),
  );
  return found;
}

// ------------------------------------------------------------------------------------------------ auth

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(320),
  password: z.string().min(1, "Enter your password.").max(200),
});

/** Only same-site admin paths are allowed as the post-login destination (no open redirects). */
function safeNext(raw: FormDataEntryValue | null) {
  const next = typeof raw === "string" ? raw : "";
  return /^\/admin(\/[A-Za-z0-9_\-/]*)?$/.test(next) && !next.startsWith("/admin/login") ? next : "/admin";
}

export async function signIn(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail("Supabase is not configured.");

  const parsed = credentials.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return fail("Check the highlighted fields.", fieldErrors);
  }

  const supabase = await createClient();
  const unreachable = fail("Could not reach the sign-in service. Check your connection and try again.");
  let signInError: AuthError | null = null;
  try {
    ({ error: signInError } = await supabase.auth.signInWithPassword(parsed.data));
  } catch (error) {
    console.error("[admin] sign in:", error);
    return unreachable;
  }
  if (signInError) {
    if (isAuthRetryableFetchError(signInError)) return unreachable;
    if (signInError.status === 429) return fail("Too many attempts. Wait a minute and try again.");
    // Same message for unknown email and wrong password.
    return fail("Email or password is incorrect.");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { isAdmin, error } = user ? await checkIsAdmin(supabase, user.id) : { isAdmin: false, error: null };
  if (error || !isAdmin) {
    await supabase.auth.signOut();
    return fail(error ? "Could not check admin access. Try again." : "This account does not have admin access.");
  }

  return { status: "success", message: "Signed in.", redirectTo: safeNext(formData.get("next")) };
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const supabase = await createClient();
  await supabase.auth.signOut();
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
