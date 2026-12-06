/**
 * Types for the Supabase schema in supabase/migrations.
 * Hand-written to match the migrations; you can replace this file with generated types:
 *   npx supabase gen types typescript --project-id <your-project-ref> > src/lib/supabase/database.types.ts
 */

type Timestamps = { created_at: string; updated_at: string };

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

export type SectionKey = "about" | "destinations" | "schools" | "how_it_works" | "gallery" | "after_trip" | "cta";
export type StatKey = "students" | "years" | "trips" | "schools" | "photos" | "films";
export type GalleryKind = "photo" | "film";

export type HeroRow = Timestamps & {
  id: number;
  title: string;
  image_url: string;
  image_alt: string;
  video_mp4_url: string | null;
  video_webm_url: string | null;
  primary_button_text: string;
  primary_button_link: string;
  secondary_button_text: string | null;
  secondary_button_link: string | null;
  trips_heading: string;
};

export type SectionRow = Timestamps & {
  key: SectionKey;
  eyebrow: string | null;
  title: string;
  body: string | null;
  image_url: string | null;
  image_alt: string | null;
  inline_image_urls: string[];
  cta_text: string | null;
  cta_link: string | null;
};

export type StatRow = Timestamps & {
  key: StatKey;
  value: number;
  suffix: string;
  label: string;
  short_label: string;
  is_active: boolean;
};

type Collection = Timestamps & { id: string; display_order: number; is_active: boolean };

export type TripRow = Collection & {
  title: string;
  start_date: string;
  end_date: string;
  price_egp: number;
  image_url: string;
  image_alt: string;
};

export type DestinationRow = Collection & {
  slug: string;
  name: string;
  blurb: string;
  from_price_egp: number;
  image_url: string;
  image_alt: string;
};

export type SchoolRow = Collection & { name: string };

export type StepRow = Collection & { title: string; body: string };

export type GalleryRow = Collection & {
  kind: GalleryKind;
  image_url: string;
  alt_text: string;
  width: number;
  height: number;
  label: string | null;
  duration: string | null;
  link_url: string | null;
};

export type AfterTripRow = Collection & {
  title: string;
  body: string;
  meta: string | null;
  image_url: string;
  image_alt: string;
  is_film: boolean;
};

type Writable<Row> = Omit<Row, "created_at" | "updated_at">;
type WithOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
type CollectionDefaults = "id" | "display_order" | "is_active";
type CollectionInsert<Row extends Collection> = Omit<Writable<Row>, CollectionDefaults> &
  Partial<Pick<Collection, CollectionDefaults>>;

export type Database = {
  public: {
    Tables: {
      admin_users: Table<{ user_id: string; created_at: string }, { user_id: string }>;
      hero_content: Table<HeroRow, WithOptional<Writable<HeroRow>, "id" | "trips_heading">>;
      section_content: Table<SectionRow, Writable<SectionRow>>;
      statistics: Table<StatRow, Writable<StatRow>>;
      trips: Table<TripRow, CollectionInsert<TripRow>>;
      destinations: Table<DestinationRow, CollectionInsert<DestinationRow>>;
      partner_schools: Table<SchoolRow, CollectionInsert<SchoolRow>>;
      process_steps: Table<StepRow, CollectionInsert<StepRow>>;
      gallery_items: Table<GalleryRow, CollectionInsert<GalleryRow>>;
      after_trip_cards: Table<AfterTripRow, CollectionInsert<AfterTripRow>>;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type TableName = keyof Database["public"]["Tables"];
