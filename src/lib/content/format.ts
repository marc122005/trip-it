import type { StatRow } from "~/lib/supabase/database.types";

const number = new Intl.NumberFormat("en-US");

export const formatEgp = (value: number) => `EGP ${number.format(value)}`;

export const formatStat = (stat: Pick<StatRow, "value" | "suffix"> | undefined) =>
  stat ? `${number.format(stat.value)}${stat.suffix}` : null;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const dayMonthYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "12 – 14 Mar", "30 Apr – 2 May", "30 Dec 2026 – 2 Jan 2027" from ISO dates (YYYY-MM-DD). */
export function formatDateRange(startIso: string, endIso: string) {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "";
  if (startIso === endIso) return dayMonth.format(start);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  if (sameYear && start.getUTCMonth() === end.getUTCMonth()) return `${day.format(start)} – ${dayMonth.format(end)}`;
  if (sameYear) return `${dayMonth.format(start)} – ${dayMonth.format(end)}`;
  return `${dayMonthYear.format(start)} – ${dayMonthYear.format(end)}`;
}

/** Today's date (YYYY-MM-DD) in Egypt, where the trips run. */
export function todayInCairo() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
}

export const isExternalLink = (href: string) => href.startsWith("https://");

/** Props for an <a> that opens external links safely in a new tab. */
export const linkProps = (href: string) =>
  isExternalLink(href) ? { href, target: "_blank", rel: "noopener noreferrer" } : { href };
