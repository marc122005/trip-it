import "server-only";

import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";

import type { SectionKey, SectionRow, StatKey, StatRow } from "~/lib/supabase/database.types";
import { isSupabaseConfigured, SupabaseConfigError } from "~/lib/supabase/env";
import { createPublicClient } from "~/lib/supabase/server";

import { todayInCairo } from "./format";
import { CONTENT_REVALIDATE_SECONDS, CONTENT_TAGS } from "./tags";

/**
 * Public content reads. Each query is cached in the Next.js Data Cache under its own tag, so the home page
 * stays static; admin writes call revalidateTag() for the matching tag and the page is regenerated.
 */

export class ContentLoadError extends Error {
  constructor(what: string, cause: unknown) {
    super(`Could not load ${what} from Supabase.`, { cause });
    this.name = "ContentLoadError";
  }
}

const isBuild = process.env.NEXT_PHASE === "phase-production-build";

/**
 * Runs a cached query. On failure during `next build` (Supabase not configured yet, or unreachable), the
 * route is switched to dynamic rendering instead of failing the build or baking an error page into the
 * static output; at request time the error reaches the route's error.tsx.
 */
async function load<T>(what: string, query: () => Promise<T>): Promise<T> {
  if (!isSupabaseConfigured) {
    if (isBuild) await connection();
    throw new SupabaseConfigError();
  }
  try {
    return await query();
  } catch (error) {
    console.error(`[content] ${what}:`, error);
    if (isBuild) await connection();
    throw new ContentLoadError(what, error);
  }
}

function cached<T>(key: string, tag: string, fn: () => Promise<T>) {
  return unstable_cache(fn, ["content", key], { tags: [tag], revalidate: CONTENT_REVALIDATE_SECONDS });
}

// ----------------------------------------------------------------------------------------------- queries

const heroQuery = cached("hero", CONTENT_TAGS.hero, async () => {
  const { data, error } = await createPublicClient()
    .from("hero_content")
    .select(
      "title, image_url, image_alt, video_mp4_url, video_webm_url, primary_button_text, primary_button_link, secondary_button_text, secondary_button_link, trips_heading",
    )
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  return data;
});

const sectionsQuery = cached("sections", CONTENT_TAGS.sections, async () => {
  const { data, error } = await createPublicClient()
    .from("section_content")
    .select("key, eyebrow, title, body, image_url, image_alt, inline_image_urls, cta_text, cta_link");
  if (error) throw error;
  return data;
});

const statsQuery = cached("stats", CONTENT_TAGS.stats, async () => {
  const { data, error } = await createPublicClient()
    .from("statistics")
    .select("key, value, suffix, label, short_label")
    .eq("is_active", true);
  if (error) throw error;
  return data;
});

/** The next trips that have not started yet (Cairo time), soonest first. Four fit the hero layout. */
const tripsQuery = cached("trips", CONTENT_TAGS.trips, async () => {
  const { data, error } = await createPublicClient()
    .from("trips")
    .select("id, title, start_date, end_date, price_egp, image_url, image_alt")
    .eq("is_active", true)
    .gte("start_date", todayInCairo())
    .order("start_date", { ascending: true })
    .order("display_order", { ascending: true })
    .limit(4);
  if (error) throw error;
  return data;
});

const destinationsQuery = cached("destinations", CONTENT_TAGS.destinations, async () => {
  const { data, error } = await createPublicClient()
    .from("destinations")
    .select("id, slug, name, blurb, from_price_egp, image_url, image_alt")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
});

const schoolsQuery = cached("schools", CONTENT_TAGS.schools, async () => {
  const { data, error } = await createPublicClient()
    .from("partner_schools")
    .select("id, name")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
});

const stepsQuery = cached("steps", CONTENT_TAGS.steps, async () => {
  const { data, error } = await createPublicClient()
    .from("process_steps")
    .select("id, title, body")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data;
});

const galleryQuery = cached("gallery", CONTENT_TAGS.gallery, async () => {
  const { data, error } = await createPublicClient()
    .from("gallery_items")
    .select("id, kind, image_url, alt_text, width, height, label, duration, link_url")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .limit(40);
  if (error) throw error;
  return data;
});

const afterTripQuery = cached("after-trip", CONTENT_TAGS.afterTrip, async () => {
  const { data, error } = await createPublicClient()
    .from("after_trip_cards")
    .select("id, title, body, meta, image_url, image_alt, is_film")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data;
});

// ----------------------------------------------------------------------------------------------- public API
// React cache() dedupes calls within one render (several sections read the stats and section copy).

export const getHero = cache(() => load("the hero", heroQuery));

export type SectionCopy = Omit<SectionRow, "created_at" | "updated_at">;

export const getSections = cache(async () => {
  const rows = await load("section copy", sectionsQuery);
  return Object.fromEntries(rows.map((r) => [r.key, r])) as Partial<Record<SectionKey, SectionCopy>>;
});

export const getSection = async (key: SectionKey) => (await getSections())[key] ?? null;

export type PublicStat = Pick<StatRow, "key" | "value" | "suffix" | "label" | "short_label">;

export const getStats = cache(async () => {
  const rows = await load("statistics", statsQuery);
  return Object.fromEntries(rows.map((r) => [r.key, r])) as Partial<Record<StatKey, PublicStat>>;
});

export const getUpcomingTrips = cache(() => load("trips", tripsQuery));
export const getDestinations = cache(() => load("destinations", destinationsQuery));
export const getPartnerSchools = cache(() => load("partner schools", schoolsQuery));
export const getProcessSteps = cache(() => load("how-it-works steps", stepsQuery));
export const getGalleryItems = cache(() => load("gallery", galleryQuery));
export const getAfterTripCards = cache(() => load("after-trip cards", afterTripQuery));
