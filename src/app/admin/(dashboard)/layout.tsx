import { AdminNav } from "~/components/admin/admin-nav";
import { ConfigNotice } from "~/components/admin/config-notice";
import { SignOutButton } from "~/components/admin/sign-out-button";
import { requireAdminPage } from "~/lib/admin/auth";
import { RESOURCE_KEYS, RESOURCES } from "~/lib/admin/resources";

const NAV = RESOURCE_KEYS.map((k) => ({ href: `/admin/${k}`, label: RESOURCES[k].title }));

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage();

  if (session.state === "unconfigured") {
    return (
      <main id="main" className="mx-auto grid min-h-svh max-w-lg place-items-center px-4">
        <ConfigNotice />
      </main>
    );
  }

  if (session.state === "forbidden") {
    return (
      <main id="main" className="mx-auto grid min-h-svh max-w-md place-items-center px-4 text-center">
        <div>
          <p className="eyebrow">No access</p>
          <h1 className="display-1 mt-6 text-5xl">Admins only.</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            {session.user.email} is signed in but is not an admin. Ask an administrator to add this account.
          </p>
          <SignOutButton size="lg" className="mt-8" />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminNav items={NAV} email={session.user.email ?? "Signed in"} />
      <main id="main" className="px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
