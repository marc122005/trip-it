import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { AdminLink as Link } from "~/components/admin/admin-link";
import { notFound } from "next/navigation";

import { AdminForm } from "~/components/admin/admin-form";
import { DeletableRow } from "~/components/admin/delete-button";
import { PageHeader } from "~/components/admin/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { adminDb, getRow, listRows } from "~/lib/admin/data";
import { getResource, type ResourceKey } from "~/lib/admin/resources";
import { isPastTrip, summarize } from "~/lib/admin/summary";
import { todayInCairo } from "~/lib/content/format";

type Params = { resource: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { resource } = await params;
  return { title: getResource(resource)?.title ?? "Not found" };
}

export default async function ResourcePage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ resource: key }, { created }] = await Promise.all([params, searchParams]);
  const resource = getResource(key);
  if (!resource) notFound();

  const db = await adminDb();
  if (!db) return null;

  // Single-row content (the hero) is edited right here.
  if (resource.mode === "singleton") {
    const row = await getRow(db, resource, "1");
    return (
      <>
        <PageHeader title={resource.title} description={resource.description} />
        {row ? (
          <AdminForm resourceKey={key as ResourceKey} rowId="1" initial={row} />
        ) : (
          <MissingSeed />
        )}
      </>
    );
  }

  const rows = await listRows(db, resource);
  const today = todayInCairo();

  return (
    <>
      <PageHeader
        title={resource.title}
        description={resource.description}
        actions={
          resource.mode === "collection" && (
            <Button asChild>
              <Link href={`/admin/${key}/new`}>
                <Plus /> Add {resource.singular}
              </Link>
            </Button>
          )
        }
      />

      {created && (
        <p role="status" className="mb-4 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          Added. The site is updated.
        </p>
      )}

      {rows.length === 0 ? (
        resource.mode === "collection" ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
            <p className="font-semibold">No {resource.title.toLowerCase()} yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">This section is hidden on the site until you add one.</p>
          </div>
        ) : (
          <MissingSeed />
        )
      ) : (
        <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-surface">
          {rows.map((row) => {
            const id = String(row[resource.idColumn]);
            const { title, subtitle, image } = summarize(resource, row);
            const hidden = row.is_active === false;
            const past = isPastTrip(resource, row, today);
            const link = (
                <Link href={`/admin/${key}/${id}`} className="group flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                  {resource.fields.some((f) => f.type === "media") && (
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {image && <Image src={image} alt="" fill sizes="56px" className="object-cover" />}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold group-hover:text-primary">{title || "Untitled"}</p>
                    {subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {hidden && <Badge variant="outline">Hidden</Badge>}
                    {past && !hidden && <Badge variant="outline">Past</Badge>}
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
            );
            const rowClass = "flex items-center gap-3 p-3 sm:gap-4 sm:p-4";
            return resource.mode === "collection" ? (
              <DeletableRow key={id} resourceKey={key} id={id} label={title || resource.singular} className={rowClass}>
                {link}
              </DeletableRow>
            ) : (
              <li key={id} className={rowClass}>
                {link}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function MissingSeed() {
  return (
    <div role="alert" className="rounded-2xl border border-dashed border-white/15 p-8 text-sm">
      <p className="font-semibold">This content has not been set up in the database.</p>
      <p className="mt-1 text-muted-foreground">
        Run <code>supabase/seed.sql</code> in the Supabase SQL editor (see the README), then reload this page.
      </p>
    </div>
  );
}
