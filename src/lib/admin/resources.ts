/**
 * Admin resources: one entry per editable content type. Pure data (no functions), so the same config
 * drives the client forms and the server-side validation in lib/admin/validation.ts.
 */

import type { BucketKind } from "~/lib/storage";
import { CONTENT_TAGS, type ContentTag } from "~/lib/content/tags";
import type { SectionKey, StatKey, TableName } from "~/lib/supabase/database.types";

type Base = {
  name: string;
  label: string;
  help?: string;
  required?: boolean;
  /** Optional text stored in a NOT NULL column: an empty input is saved as "" instead of null. */
  emptyAsBlank?: boolean;
};

export type Field =
  | (Base & { type: "text"; maxLength: number; placeholder?: string })
  | (Base & { type: "textarea"; maxLength: number; rows?: number })
  | (Base & { type: "number"; min?: number; max?: number; hidden?: boolean })
  | (Base & { type: "date" })
  | (Base & { type: "checkbox" })
  | (Base & { type: "select"; options: readonly { value: string; label: string }[] })
  /** In-page anchor (#request), site path (/about) or https URL. */
  | (Base & { type: "link"; placeholder?: string })
  /** https URL only. */
  | (Base & { type: "url"; placeholder?: string })
  | (Base & { type: "media"; kind: BucketKind; folder: string; dimensions?: { width: string; height: string } })
  | (Base & { type: "media-list"; kind: "images"; folder: string; max: number });

export type ResourceMode = "singleton" | "fixed" | "collection";

export type Resource = {
  key: string;
  table: TableName;
  tag: ContentTag;
  title: string;
  singular: string;
  description: string;
  mode: ResourceMode;
  idColumn: "id" | "key";
  fields: readonly Field[];
  /** Fixed-row resources: the allowed row ids and their display names. */
  rows?: Readonly<Record<string, string>>;
  /** Fixed-row resources: which fields each row uses (others are left untouched). */
  fieldsFor?: Readonly<Record<string, readonly string[]>>;
  /** Per-row help text overrides. */
  helpFor?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Column used to order the admin list. */
  orderBy?: string;
};

const order: Field = {
  type: "number",
  name: "display_order",
  label: "Order",
  help: "Lower numbers show first.",
  min: -1000,
  max: 1000,
  required: true,
};
const active: Field = { type: "checkbox", name: "is_active", label: "Show on the site" };

const sectionKeys: Record<SectionKey, string> = {
  about: "01 · Who we are",
  destinations: "02 · Destinations",
  schools: "03 · For schools",
  how_it_works: "04 · How it works",
  gallery: "05 · Past trips",
  after_trip: "06 · After the trip",
  cta: "Request a trip (closing banner)",
};

const statKeys: Record<StatKey, string> = {
  students: "Students travelled",
  years: "Years on the road",
  trips: "Trips run",
  schools: "Partner schools",
  photos: "Photos",
  films: "Films",
};

export const RESOURCES = {
  hero: {
    key: "hero",
    table: "hero_content",
    tag: CONTENT_TAGS.hero,
    title: "Hero",
    singular: "hero",
    description: "The headline, background photo or film and buttons at the top of the page.",
    mode: "singleton",
    idColumn: "id",
    fields: [
      { type: "textarea", name: "title", label: "Headline", maxLength: 120, rows: 2, required: true },
      { type: "media", name: "image_url", label: "Background photo", kind: "images", folder: "hero", required: true,
        help: "Also used as the poster while the film loads, and for visitors who prefer reduced motion." },
      { type: "text", name: "image_alt", label: "Photo description (alt text)", maxLength: 200, required: true },
      { type: "media", name: "video_mp4_url", label: "Background film (MP4)", kind: "videos", folder: "hero",
        help: "Optional. Muted 10–20 s loop, under ~4 MB is best. Without it, public/videos/hero.mp4 is used if present." },
      { type: "media", name: "video_webm_url", label: "Background film (WebM, optional)", kind: "videos", folder: "hero" },
      { type: "text", name: "primary_button_text", label: "Main button text", maxLength: 40, required: true },
      { type: "link", name: "primary_button_link", label: "Main button link", required: true, placeholder: "#request" },
      { type: "text", name: "secondary_button_text", label: "Second button text", maxLength: 40,
        help: "Leave text or link empty to hide the second button." },
      { type: "url", name: "secondary_button_link", label: "Second button link", placeholder: "https://www.instagram.com/reel/…" },
      { type: "text", name: "trips_heading", label: "Trips strip heading", maxLength: 60, required: true },
    ],
  },
  sections: {
    key: "sections",
    table: "section_content",
    tag: CONTENT_TAGS.sections,
    title: "Section copy",
    singular: "section",
    description: "Headings, text and images for each part of the home page.",
    mode: "fixed",
    idColumn: "key",
    rows: sectionKeys,
    fields: [
      { type: "text", name: "eyebrow", label: "Eyebrow (small label above the heading)", maxLength: 60 },
      { type: "textarea", name: "title", label: "Heading", maxLength: 200, rows: 2, required: true },
      { type: "textarea", name: "body", label: "Text", maxLength: 1000, rows: 3 },
      { type: "media", name: "image_url", label: "Image", kind: "images", folder: "sections" },
      { type: "text", name: "image_alt", label: "Image description (alt text)", maxLength: 200,
        help: "Leave empty only if the image is decorative." },
      { type: "media-list", name: "inline_image_urls", label: "Round photos in the heading", kind: "images", folder: "sections", max: 3 },
      { type: "text", name: "cta_text", label: "Button text", maxLength: 40 },
      { type: "link", name: "cta_link", label: "Button link", placeholder: "#request" },
    ],
    fieldsFor: {
      about: ["eyebrow", "title", "body", "image_url", "image_alt", "inline_image_urls"],
      destinations: ["eyebrow", "title", "body"],
      schools: ["eyebrow", "title", "body", "image_url", "image_alt", "cta_text", "cta_link"],
      how_it_works: ["eyebrow", "title", "body", "cta_text", "cta_link"],
      gallery: ["eyebrow", "title", "body", "cta_text", "cta_link"],
      after_trip: ["eyebrow", "title"],
      cta: ["title", "cta_text", "cta_link"],
    },
    helpFor: {
      about: {
        title: "Write {1} and {2} where the round photos should appear.",
        body: "Shown next to the big students number.",
      },
      schools: {
        title: "Write {count} where the partner-schools number (from Statistics) should appear.",
        image_url: "Background photo of the section.",
      },
      gallery: { body: "Shown above the buttons at the bottom of the gallery." },
      cta: { cta_link: "Leave empty to use the contact email (or Instagram if no email is set)." },
    },
  },
  stats: {
    key: "stats",
    table: "statistics",
    tag: CONTENT_TAGS.stats,
    title: "Statistics",
    singular: "statistic",
    description: "The numbers shown in Who we are, For schools and Past trips.",
    mode: "fixed",
    idColumn: "key",
    rows: statKeys,
    orderBy: "key",
    fields: [
      { type: "number", name: "value", label: "Number", min: 0, max: 100_000_000, required: true },
      { type: "text", name: "suffix", label: "Suffix", maxLength: 4, placeholder: "+", help: "Optional, e.g. + or k.", emptyAsBlank: true },
      { type: "text", name: "label", label: "Label", maxLength: 80, required: true },
      { type: "text", name: "short_label", label: "Short label", maxLength: 30, required: true,
        help: "Used where space is tight (the gallery header)." },
      active,
    ],
  },
  trips: {
    key: "trips",
    table: "trips",
    tag: CONTENT_TAGS.trips,
    title: "Trips",
    singular: "trip",
    description: "Leaving soon: the next four upcoming trips appear in the hero. Past trips hide automatically.",
    mode: "collection",
    idColumn: "id",
    orderBy: "start_date",
    fields: [
      { type: "text", name: "title", label: "Title", maxLength: 80, required: true },
      { type: "date", name: "start_date", label: "Start date", required: true },
      { type: "date", name: "end_date", label: "End date", required: true },
      { type: "number", name: "price_egp", label: "Price per student (EGP)", min: 0, max: 10_000_000, required: true },
      { type: "media", name: "image_url", label: "Photo", kind: "images", folder: "trips", required: true },
      { type: "text", name: "image_alt", label: "Photo description (alt text)", maxLength: 200, required: true },
      order,
      active,
    ],
  },
  destinations: {
    key: "destinations",
    table: "destinations",
    tag: CONTENT_TAGS.destinations,
    title: "Destinations",
    singular: "destination",
    description: "The cards in the Destinations section.",
    mode: "collection",
    idColumn: "id",
    orderBy: "display_order",
    fields: [
      { type: "text", name: "name", label: "Name", maxLength: 60, required: true },
      { type: "text", name: "slug", label: "Slug", maxLength: 60, required: true, placeholder: "ain-sokhna",
        help: "Lowercase letters, numbers and dashes. Must be unique." },
      { type: "text", name: "blurb", label: "Short description", maxLength: 160, required: true },
      { type: "number", name: "from_price_egp", label: "Price from (EGP)", min: 0, max: 10_000_000, required: true },
      { type: "media", name: "image_url", label: "Photo (portrait works best)", kind: "images", folder: "destinations", required: true },
      { type: "text", name: "image_alt", label: "Photo description (alt text)", maxLength: 200, required: true },
      order,
      active,
    ],
  },
  schools: {
    key: "schools",
    table: "partner_schools",
    tag: CONTENT_TAGS.schools,
    title: "Partner schools",
    singular: "school",
    description: "Names in the moving strip of the For schools section.",
    mode: "collection",
    idColumn: "id",
    orderBy: "display_order",
    fields: [{ type: "text", name: "name", label: "School name", maxLength: 60, required: true }, order, active],
  },
  steps: {
    key: "steps",
    table: "process_steps",
    tag: CONTENT_TAGS.steps,
    title: "How it works",
    singular: "step",
    description: "The numbered steps. Numbers (01, 02…) follow the order.",
    mode: "collection",
    idColumn: "id",
    orderBy: "display_order",
    fields: [
      { type: "text", name: "title", label: "Title", maxLength: 40, required: true },
      { type: "textarea", name: "body", label: "Text", maxLength: 400, rows: 3, required: true },
      order,
      active,
    ],
  },
  gallery: {
    key: "gallery",
    table: "gallery_items",
    tag: CONTENT_TAGS.gallery,
    title: "Gallery",
    singular: "gallery item",
    description: "Photos and films in Past trips. Films link out to Instagram.",
    mode: "collection",
    idColumn: "id",
    orderBy: "display_order",
    fields: [
      { type: "select", name: "kind", label: "Type", required: true,
        options: [{ value: "photo", label: "Photo" }, { value: "film", label: "Film (links to a video)" }] },
      { type: "media", name: "image_url", label: "Photo / film cover", kind: "images", folder: "gallery", required: true,
        dimensions: { width: "width", height: "height" } },
      { type: "number", name: "width", label: "Width", min: 1, max: 20000, hidden: true, required: true },
      { type: "number", name: "height", label: "Height", min: 1, max: 20000, hidden: true, required: true },
      { type: "text", name: "alt_text", label: "Description (alt text)", maxLength: 200, required: true },
      { type: "text", name: "label", label: "Badge (photos)", maxLength: 40, placeholder: "Ain Sokhna", help: "Optional place name shown on the photo." },
      { type: "text", name: "duration", label: "Duration (films)", maxLength: 5, placeholder: "0:38", help: "Required for films, as m:ss." },
      { type: "url", name: "link_url", label: "Film link (films)", placeholder: "https://www.instagram.com/reel/…", help: "Required for films." },
      order,
      active,
    ],
  },
  afterTrip: {
    key: "afterTrip",
    table: "after_trip_cards",
    tag: CONTENT_TAGS.afterTrip,
    title: "After the trip",
    singular: "card",
    description: "The cards in the After the trip section.",
    mode: "collection",
    idColumn: "id",
    orderBy: "display_order",
    fields: [
      { type: "text", name: "title", label: "Title", maxLength: 60, required: true },
      { type: "textarea", name: "body", label: "Text", maxLength: 300, rows: 2, required: true },
      { type: "text", name: "meta", label: "Small print", maxLength: 120 },
      { type: "media", name: "image_url", label: "Photo", kind: "images", folder: "after-trip", required: true },
      { type: "text", name: "image_alt", label: "Photo description (alt text)", maxLength: 200, required: true },
      { type: "checkbox", name: "is_film", label: "Show the film (play) icon" },
      order,
      active,
    ],
  },
} as const satisfies Record<string, Resource>;

export type ResourceKey = keyof typeof RESOURCES;

export const RESOURCE_KEYS = Object.keys(RESOURCES) as ResourceKey[];

export function getResource(key: string): Resource | null {
  return Object.hasOwn(RESOURCES, key) ? (RESOURCES[key as ResourceKey] as Resource) : null;
}

/** Fields that apply to a given row (fixed-row resources can use a subset). */
export function fieldsForRow(resource: Resource, rowId: string | null): readonly Field[] {
  const names = rowId ? resource.fieldsFor?.[rowId] : undefined;
  return names ? resource.fields.filter((f) => names.includes(f.name)) : resource.fields;
}

export function helpFor(resource: Resource, rowId: string | null, field: Field) {
  return (rowId && resource.helpFor?.[rowId]?.[field.name]) ?? field.help;
}

export const MEDIA_FIELD_TYPES = ["media", "media-list"] as const;
