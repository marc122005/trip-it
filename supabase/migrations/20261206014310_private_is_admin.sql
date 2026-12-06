-- Move is_admin() out of the API-exposed public schema (Supabase advisor 0028/0029: SECURITY DEFINER
-- functions in an exposed schema can be called by anyone through /rest/v1/rpc/...).
--
-- ALTER FUNCTION ... SET SCHEMA keeps the same function, so every RLS policy that uses it keeps working.
-- The API roles still need USAGE on the schema and EXECUTE on the function, because policies run as the
-- requesting role; the private schema is simply not exposed by the Data API.
-- The app checks admin status by reading the user's own row in public.admin_users instead.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

alter function public.is_admin() set schema private;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;
