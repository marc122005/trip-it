/**
 * Public Supabase settings. Both values are safe to ship to the browser: access is governed by RLS.
 * The secret (service role) key is used only by the server-side payment code: see lib/payments/config.ts.
 *
 * NEXT_PUBLIC_* variables must be referenced literally so Next.js can inline them in client bundles.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || undefined;
// Prefer the new publishable key (sb_publishable_...); fall back to the legacy anon key.
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  undefined;

function validUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.hostname === "localhost" || u.hostname === "127.0.0.1" ? u.origin : undefined;
  } catch {
    return undefined;
  }
}

const origin = validUrl(url);

export const supabaseEnv = origin && key ? ({ url: origin, key } as const) : null;

export const isSupabaseConfigured = supabaseEnv !== null;

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    );
    this.name = "SupabaseConfigError";
  }
}

export function requireSupabaseEnv() {
  if (!supabaseEnv) throw new SupabaseConfigError();
  return supabaseEnv;
}
