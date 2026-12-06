import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AdminForm } from "~/components/admin/admin-form";
import { PageHeader } from "~/components/admin/page-header";
import { adminDb, getRow, nextDisplayOrder, type Row } from "~/lib/admin/data";
import { getResource, type ResourceKey } from "~/lib/admin/resources";
import { summarize } from "~/lib/admin/summary";
import { isValidRowId } from "~/lib/admin/validation";

type Params = { resource: string; id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { resource, id } = await params;
  const r = getResource(resource);
  if (!r) return { title: "Not found" };
  return { title: id === "new" ? `New ${r.singular}` : `Edit ${r.singular}` };
}

export default async function EditPage({ params }: { params: Promise<Params> }) {
  const { resource: key, id } = await params;
  const resource = getResource(key);
  if (!resource) notFound();
  if (resource.mode === "singleton") redirect(`/admin/${key}`);

  const isNew = id === "new";
  if (isNew && resource.mode !== "collection") notFound();
  if (!isNew && !isValidRowId(resource, id)) notFound();

  const db = await adminDb();
  if (!db) return null;

  let initial: Row;
  if (isNew) {
    initial = { is_active: true, display_order: await nextDisplayOrder(db, resource) };
  } else {
    const row = await getRow(db, resource, id);
    if (!row) notFound();
    initial = row;
  }

  const back = { href: `/admin/${key}`, label: resource.title };
  const heading = isNew
    ? `New ${resource.singular}`
    : resource.mode === "fixed"
      ? (resource.rows?.[id] ?? id)
      : summarize(resource, initial).title || `Edit ${resource.singular}`;

  return (
    <>
      <PageHeader title={heading} back={back} description={isNew ? resource.description : undefined} />
      <AdminForm resourceKey={key as ResourceKey} rowId={isNew ? null : id} initial={initial} />
    </>
  );
}
