import type { Metadata } from "next";
import Image from "next/image";
import { AdminLink as Link } from "~/components/admin/admin-link";

import { ConfigNotice } from "~/components/admin/config-notice";
import { LoginForm } from "~/components/admin/login-form";
import { isSupabaseConfigured } from "~/lib/supabase/env";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;

  return (
    <main id="main" className="grid min-h-svh place-items-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" aria-label="Tripit home">
          <Image src="/logo/tripit-logo.png" alt="Tripit" width={503} height={536} className="h-10 w-auto" priority />
        </Link>
        <p className="eyebrow mt-10">Content admin</p>
        <h1 className="display-1 mt-4 text-5xl">Sign in.</h1>
        <p className="mt-3 text-sm text-muted-foreground">For Tripit staff. Accounts are created by an administrator.</p>
        <div className="mt-8">
          {isSupabaseConfigured ? <LoginForm next={typeof next === "string" ? next : undefined} /> : <ConfigNotice />}
        </div>
      </div>
    </main>
  );
}
