-- Table privileges for the Data API roles.
--
-- Newer Supabase projects no longer give the API roles (anon, authenticated) access to new tables
-- automatically: each table must be granted explicitly. Row Level Security then decides which rows
-- each request can see or change. This migration grants only what the app uses and removes the rest
-- (notably TRUNCATE, which bypasses RLS).

revoke all on table
  public.admin_users,
  public.hero_content,
  public.section_content,
  public.statistics,
  public.trips,
  public.destinations,
  public.partner_schools,
  public.process_steps,
  public.gallery_items,
  public.after_trip_cards
from anon, authenticated;

-- Everyone (visitors and signed-in users) may read content; RLS limits visitors to rows marked as shown.
grant select on table
  public.hero_content,
  public.section_content,
  public.statistics,
  public.trips,
  public.destinations,
  public.partner_schools,
  public.process_steps,
  public.gallery_items,
  public.after_trip_cards
to anon, authenticated;

-- Signed-in users may attempt writes; RLS only lets admins (public.is_admin()) through.
grant update on table public.hero_content, public.section_content, public.statistics to authenticated;
grant insert, update, delete on table
  public.trips,
  public.destinations,
  public.partner_schools,
  public.process_steps,
  public.gallery_items,
  public.after_trip_cards
to authenticated;

-- A signed-in user may read their own admin_users row (RLS); nobody may change it through the API.
grant select on table public.admin_users to authenticated;

-- Functions used by policies and check constraints.
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_safe_link(text), public.is_media_url(text) to anon, authenticated;
