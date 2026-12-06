/** Shown in /admin when the Supabase environment variables are missing. */
export function ConfigNotice() {
  return (
    <div role="alert" className="rounded-2xl border border-white/10 bg-surface p-5 text-sm leading-relaxed">
      <p className="font-semibold">Supabase is not configured yet.</p>
      <p className="mt-2 text-muted-foreground">
        Add these to <code className="text-foreground">.env.local</code> (or your host&apos;s environment settings) and restart the
        server:
      </p>
      <pre className="mt-3 overflow-auto rounded-xl bg-background p-3 text-xs">
        {`NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
      </pre>
      <p className="mt-3 text-muted-foreground">Setup steps are in the README under “Supabase setup”.</p>
    </div>
  );
}
