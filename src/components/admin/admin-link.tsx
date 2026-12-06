import type { ComponentProps } from "react";

/**
 * Plain link for the admin. Admin pages are rendered on the server for every request, so a full page load
 * costs little, and it avoids Next.js 15.5's client router: a client-side navigation started right after a
 * page load or a Server Action intermittently never finished. Swap for next/link after upgrading to Next 16.
 */
export function AdminLink({ prefetch: _prefetch, ...props }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) {
  return <a {...props} />;
}
