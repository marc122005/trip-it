"use client";

import { ExternalLink, LayoutDashboard, Menu } from "lucide-react";
import { AdminLink as Link } from "~/components/admin/admin-link";
import { usePathname } from "next/navigation";

import { Button } from "~/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "~/components/ui/sheet";
import { cn } from "~/lib/utils";

import { SignOutButton } from "./sign-out-button";

type Item = { href: string; label: string };

function Links({ items }: { items: Item[] }) {
  const pathname = usePathname();
  const all = [{ href: "/admin", label: "Overview" }, ...items];
  return (
    <ul className="space-y-0.5">
      {all.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
                active ? "bg-primary font-semibold text-primary-foreground" : "text-foreground/80 hover:bg-white/5",
              )}
            >
              {item.href === "/admin" && <LayoutDashboard className="size-4" />}
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminNav({ items, email }: { items: Item[]; email: string }) {
  const footer = (
    <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
      <a href="/" target="_blank" className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
        View the site <ExternalLink className="size-3.5" />
      </a>
      <p className="truncate text-muted-foreground" title={email}>
        {email}
      </p>
      <SignOutButton className="w-full" />
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col justify-between gap-6 border-r border-white/10 bg-surface p-4 lg:flex">
        <div>
          <p className="font-display px-3 pt-2 pb-6 text-xl font-semibold tracking-tight">Tripit admin</p>
          <nav aria-label="Admin">
            <Links items={items} />
          </nav>
        </div>
        {footer}
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-background/90 px-4 backdrop-blur lg:hidden">
        <p className="font-display font-semibold tracking-tight">Tripit admin</p>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="size-9" aria-label="Open admin menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex flex-col justify-between border-white/10 bg-surface p-4 pt-14">
            <SheetTitle className="sr-only">Admin menu</SheetTitle>
            <SheetDescription className="sr-only">Content sections</SheetDescription>
            <nav aria-label="Admin">
              <Links items={items} />
            </nav>
            {footer}
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
