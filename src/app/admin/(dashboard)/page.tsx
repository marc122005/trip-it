import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { AdminLink as Link } from "~/components/admin/admin-link";

import { PageHeader } from "~/components/admin/page-header";
import { adminDb, countRows } from "~/lib/admin/data";
import { RESOURCE_KEYS, RESOURCES } from "~/lib/admin/resources";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminHome() {
  const db = await adminDb();
  if (!db) return null;

  const counts = await Promise.all(RESOURCE_KEYS.map((k) => countRows(db, RESOURCES[k])));

  return (
    <>
      <PageHeader
        title="Content"
        description="Everything on the home page. Changes go live as soon as you save."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {RESOURCE_KEYS.map((k, i) => {
          const r = RESOURCES[k];
          const c = counts[i];
          const summary =
            r.mode === "singleton"
              ? "1 entry"
              : c?.active !== null && c?.active !== undefined
                ? `${c.active} shown · ${c.total} total`
                : `${c?.total ?? 0} entries`;
          return (
            <li key={k}>
              <Link
                href={`/admin/${k}`}
                className="group flex h-full flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-surface p-5 transition-colors hover:border-primary/60"
              >
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight">{r.title}</h2>
                  <p className="mt-1.5 text-[13px] text-muted-foreground">{r.description}</p>
                </div>
                <p className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-muted-foreground">{summary}</span>
                  <span className="inline-flex items-center gap-1 text-primary">
                    Edit <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
