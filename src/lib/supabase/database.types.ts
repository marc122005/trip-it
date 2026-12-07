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

export type BookingStatus = "pending" | "paid" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed";

export type BookingRow = Timestamps & {
  id: string;
  trip_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  amount_cents: number;
  currency: "EGP";
  status: BookingStatus;
  access_token_hash: string;
  paid_at: string | null;
};

export type PaymentRow = Timestamps & {
  id: string;
  booking_id: string;
  reference: string;
  amount_cents: number;
  currency: "EGP";
  status: PaymentStatus;
  paymob_intention_id: string | null;
  paymob_client_secret: string | null;
  paymob_order_id: number | null;
  paymob_transaction_id: number | null;
  failure_reason: string | null;
  processed_at: string | null;
};

export type ApplyPaymobResult = "paid" | "failed" | "duplicate" | "not_found" | "mismatch";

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
      bookings: Table<
        BookingRow,
        WithOptional<Writable<BookingRow>, "id" | "currency" | "status" | "paid_at">
      >;
      payments: Table<
        PaymentRow,
        WithOptional<
          Writable<PaymentRow>,
          | "id"
          | "currency"
          | "status"
          | "paymob_intention_id"
          | "paymob_client_secret"
          | "paymob_order_id"
          | "paymob_transaction_id"
          | "failure_reason"
          | "processed_at"
        >
      >;
    };
    Views: Record<never, never>;
    Functions: {
      apply_paymob_transaction: {
        Args: {
          p_reference: string;
          p_transaction_id: number;
          p_order_id: number;
          p_amount_cents: number;
          p_currency: string;
          p_success: boolean;
          p_failure_reason: string | null;
        };
        Returns: ApplyPaymobResult;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type TableName = keyof Database["public"]["Tables"];
