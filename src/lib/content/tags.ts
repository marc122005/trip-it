/** Cache tags for public content. Each admin resource invalidates its own tag after a successful write. */
export const CONTENT_TAGS = {
  hero: "content:hero",
  sections: "content:sections",
  stats: "content:stats",
  trips: "content:trips",
  destinations: "content:destinations",
  schools: "content:schools",
  steps: "content:steps",
  gallery: "content:gallery",
  afterTrip: "content:after-trip",
} as const;

export type ContentTag = (typeof CONTENT_TAGS)[keyof typeof CONTENT_TAGS];

/** Upper bound on staleness if a tag is never invalidated (e.g. a row edited directly in the Supabase dashboard). */
export const CONTENT_REVALIDATE_SECONDS = 3600;
