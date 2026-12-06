import { formatDateRange, formatEgp, formatStat } from "~/lib/content/format";

import type { Row } from "./data";
import type { Resource } from "./resources";

const s = (v: unknown) => (typeof v === "string" ? v : "");

/** One-line description of a row for the admin lists. */
export function summarize(resource: Resource, row: Row): { title: string; subtitle: string; image: string | null } {
  const image = typeof row.image_url === "string" ? row.image_url : null;
  switch (resource.key) {
    case "sections":
      return {
        title: resource.rows?.[s(row.key)] ?? s(row.key),
        subtitle: s(row.title),
        image,
      };
    case "stats":
      return {
        title: `${formatStat({ value: Number(row.value), suffix: s(row.suffix) })} ${s(row.label)}`,
        subtitle: resource.rows?.[s(row.key)] ?? s(row.key),
        image: null,
      };
    case "trips":
      return {
        title: s(row.title),
        subtitle: `${formatDateRange(s(row.start_date), s(row.end_date))} ${s(row.start_date).slice(0, 4)} · ${formatEgp(Number(row.price_egp))}`,
        image,
      };
    case "destinations":
      return { title: s(row.name), subtitle: `${s(row.blurb)} · from ${formatEgp(Number(row.from_price_egp))}`, image };
    case "schools":
      return { title: s(row.name), subtitle: "", image: null };
    case "steps":
      return { title: s(row.title), subtitle: s(row.body), image: null };
    case "gallery":
      return {
        title: s(row.alt_text),
        subtitle: row.kind === "film" ? `Film · ${s(row.duration)}` : s(row.label) || "Photo",
        image,
      };
    case "afterTrip":
      return { title: s(row.title), subtitle: s(row.body), image };
    default:
      return { title: s(row.title) || s(row.name), subtitle: "", image };
  }
}

/** Trips whose start date has passed are hidden from the site automatically. */
export function isPastTrip(resource: Resource, row: Row, today: string) {
  return resource.key === "trips" && typeof row.start_date === "string" && row.start_date < today;
}
