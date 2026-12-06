import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Resource } from "./resources";
import { getAdminSession } from "./auth";

/**
 * Database access for admin pages. Pages call this themselves (layouts and pages render in parallel, so the
 * layout's check alone does not protect a page's queries). Returns null when the caller is not an admin.
 */
export async function adminDb(): Promise<SupabaseClient | null> {
  const session = await getAdminSession();
  return session.state === "admin" ? (session.supabase as unknown as SupabaseClient) : null;
}

export type Row = Record<string, unknown>;

export async function listRows(db: SupabaseClient, resource: Resource): Promise<Row[]> {
  let q = db.from(resource.table).select("*");
  if (resource.orderBy) q = q.order(resource.orderBy, { ascending: true });
  if (resource.mode === "collection") q = q.order("created_at", { ascending: true });
  const { data, error } = await q;
  if (error) throw new Error(`Could not load ${resource.title.toLowerCase()}: ${error.message}`);
  return (data ?? []) as Row[];
}

export async function getRow(db: SupabaseClient, resource: Resource, id: string): Promise<Row | null> {
  const { data, error } = await db.from(resource.table).select("*").eq(resource.idColumn, id).maybeSingle();
  if (error) throw new Error(`Could not load this ${resource.singular}: ${error.message}`);
  return data as Row | null;
}

export async function nextDisplayOrder(db: SupabaseClient, resource: Resource) {
  const { data, error } = await db
    .from(resource.table)
    .select("display_order")
    .order("display_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return 1;
  return Number((data as Row | null)?.display_order ?? 0) + 1;
}

export async function countRows(db: SupabaseClient, resource: Resource) {
  const total = db.from(resource.table).select("*", { count: "exact", head: true });
  if (resource.mode !== "collection" && resource.key !== "stats") {
    const { count, error } = await total;
    if (error) throw new Error(error.message);
    return { total: count ?? 0, active: null };
  }
  const [all, active] = await Promise.all([
    total,
    db.from(resource.table).select("*", { count: "exact", head: true }).eq("is_active", true),
  ]);
  if (all.error) throw new Error(all.error.message);
  if (active.error) throw new Error(active.error.message);
  return { total: all.count ?? 0, active: active.count ?? 0 };
}
