-- Tripit content schema.
-- Every table here backs one part of the public home page and is edited from /admin.
-- Public visitors (anon) can read active rows only; only users listed in public.admin_users can write.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Links shown on the site may only be in-page anchors, site-relative paths or https URLs
-- (blocks javascript:, data: and similar schemes even if the app check is bypassed).
create or replace function public.is_safe_link(link text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select link is null or link ~ '^(#[A-Za-z0-9_-]+|/[^/\\]|/$|https://[^\s]+$)';
$$;

-- Image/video references: a file shipped in /public (seed content), an https URL (Supabase Storage),
-- or http on localhost (a local Supabase started with `supabase start`).
create or replace function public.is_media_url(url text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select url is null
    or url ~ '^(/[A-Za-z0-9._-][A-Za-z0-9._/-]*|https://[^\s]+|http://(localhost|127\.0\.0\.1)(:[0-9]+)?/[^\s]+)$';
$$;

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------

create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.admin_users is
  'Users allowed to edit site content. Add rows with SQL in the Supabase dashboard; the app never writes here.';

alter table public.admin_users enable row level security;

-- A signed-in user may check whether they are an admin. No insert/update/delete policies:
-- this table is managed only from the SQL editor (postgres role), never from the app.
create policy "Users can read their own admin row"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));

-- SECURITY DEFINER so policies can call it without granting read access to admin_users.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Hero (single row)
-- ---------------------------------------------------------------------------

create table public.hero_content (
  id                     smallint primary key default 1 check (id = 1),
  title                  text not null check (char_length(title) between 1 and 120),
  image_url              text not null check (public.is_media_url(image_url)),
  image_alt              text not null check (char_length(image_alt) between 1 and 200),
  video_mp4_url          text check (public.is_media_url(video_mp4_url)),
  video_webm_url         text check (public.is_media_url(video_webm_url)),
  primary_button_text    text not null check (char_length(primary_button_text) between 1 and 40),
  primary_button_link    text not null check (public.is_safe_link(primary_button_link)),
  secondary_button_text  text check (char_length(secondary_button_text) <= 40),
  secondary_button_link  text check (public.is_safe_link(secondary_button_link)),
  trips_heading          text not null default 'Leaving soon' check (char_length(trips_heading) between 1 and 60),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Section copy (one row per home page section; fixed set of keys)
-- ---------------------------------------------------------------------------

create table public.section_content (
  key               text primary key check (key in ('about', 'destinations', 'schools', 'how_it_works', 'gallery', 'after_trip', 'cta')),
  eyebrow           text check (char_length(eyebrow) <= 60),
  title             text not null check (char_length(title) between 1 and 200),
  body              text check (char_length(body) <= 1000),
  image_url         text check (public.is_media_url(image_url)),
  image_alt         text check (char_length(image_alt) <= 200),
  inline_image_urls text[] not null default '{}' check (cardinality(inline_image_urls) <= 3),
  cta_text          text check (char_length(cta_text) <= 40),
  cta_link          text check (public.is_safe_link(cta_link)),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on column public.section_content.title is
  'Supports tokens: {1}, {2}, {3} insert inline_image_urls pills (about); {count} inserts the partner-schools statistic (schools).';

-- ---------------------------------------------------------------------------
-- Statistics (fixed keys used by the layout)
-- ---------------------------------------------------------------------------

create table public.statistics (
  key         text primary key check (key in ('students', 'years', 'trips', 'schools', 'photos', 'films')),
  value       integer not null check (value >= 0),
  suffix      text not null default '' check (char_length(suffix) <= 4),
  label       text not null check (char_length(label) between 1 and 80),
  short_label text not null check (char_length(short_label) between 1 and 30),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Trips ("Leaving soon")
-- ---------------------------------------------------------------------------

create table public.trips (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 80),
  start_date    date not null,
  end_date      date not null,
  price_egp     integer not null check (price_egp >= 0),
  image_url     text not null check (public.is_media_url(image_url)),
  image_alt     text not null check (char_length(image_alt) between 1 and 200),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint trips_dates_ordered check (end_date >= start_date)
);

create index trips_public_idx on public.trips (start_date, display_order) where is_active;

-- ---------------------------------------------------------------------------
-- Destinations
-- ---------------------------------------------------------------------------

create table public.destinations (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null check (char_length(name) between 1 and 60),
  blurb          text not null check (char_length(blurb) between 1 and 160),
  from_price_egp integer not null check (from_price_egp >= 0),
  image_url      text not null check (public.is_media_url(image_url)),
  image_alt      text not null check (char_length(image_alt) between 1 and 200),
  display_order  integer not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index destinations_public_idx on public.destinations (display_order) where is_active;

-- ---------------------------------------------------------------------------
-- Partner schools (marquee)
-- ---------------------------------------------------------------------------

create table public.partner_schools (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique check (char_length(name) between 1 and 60),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index partner_schools_public_idx on public.partner_schools (display_order) where is_active;

-- ---------------------------------------------------------------------------
-- How it works steps
-- ---------------------------------------------------------------------------

create table public.process_steps (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 40),
  body          text not null check (char_length(body) between 1 and 400),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index process_steps_public_idx on public.process_steps (display_order) where is_active;

-- ---------------------------------------------------------------------------
-- Gallery (photos and films)
-- ---------------------------------------------------------------------------

create table public.gallery_items (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null default 'photo' check (kind in ('photo', 'film')),
  image_url     text not null check (public.is_media_url(image_url)),
  alt_text      text not null check (char_length(alt_text) between 1 and 200),
  width         integer not null check (width between 1 and 20000),
  height        integer not null check (height between 1 and 20000),
  label         text check (char_length(label) <= 40),
  duration      text check (duration ~ '^[0-9]{1,2}:[0-5][0-9]$'),
  link_url      text check (link_url is null or link_url ~ '^https://[^\s]+$'),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint gallery_film_fields check (kind = 'photo' or (duration is not null and link_url is not null))
);

create index gallery_items_public_idx on public.gallery_items (display_order) where is_active;

-- ---------------------------------------------------------------------------
-- After the trip cards
-- ---------------------------------------------------------------------------

create table public.after_trip_cards (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 60),
  body          text not null check (char_length(body) between 1 and 300),
  meta          text check (char_length(meta) <= 120),
  image_url     text not null check (public.is_media_url(image_url)),
  image_alt     text not null check (char_length(image_alt) between 1 and 200),
  is_film       boolean not null default false,
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index after_trip_cards_public_idx on public.after_trip_cards (display_order) where is_active;

-- ---------------------------------------------------------------------------
-- updated_at triggers, RLS and policies
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'hero_content', 'section_content', 'statistics', 'trips', 'destinations',
    'partner_schools', 'process_steps', 'gallery_items', 'after_trip_cards'
  ]
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    -- Defence in depth: the anon role can never write, whatever the policies say.
    execute format('revoke insert, update, delete, truncate on public.%I from anon', t);
  end loop;
end;
$$;

-- Singletons / fixed-key tables: anyone can read; admins can update; no inserts or deletes from the app.
create policy "Anyone can read hero" on public.hero_content
  for select to anon, authenticated using (true);
create policy "Admins can update hero" on public.hero_content
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can read section copy" on public.section_content
  for select to anon, authenticated using (true);
create policy "Admins can update section copy" on public.section_content
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can read active statistics" on public.statistics
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "Admins can update statistics" on public.statistics
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Collections: anyone can read active rows; admins can read everything and write.
do $$
declare
  t text;
begin
  foreach t in array array[
    'trips', 'destinations', 'partner_schools', 'process_steps', 'gallery_items', 'after_trip_cards'
  ]
  loop
    execute format(
      'create policy "Anyone can read active rows" on public.%I for select to anon, authenticated using (is_active or (select public.is_admin()))', t);
    execute format(
      'create policy "Admins can insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Admins can update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Admins can delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end;
$$;
