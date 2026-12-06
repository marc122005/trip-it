-- RLS / constraint checks for the Tripit content schema.
-- Run against a database where the migrations and seed have been applied, e.g. paste into the
-- Supabase SQL editor or: psql "$DATABASE_URL" -f supabase/tests/rls_checks.sql
-- Everything runs in one transaction that is rolled back, so no data is changed.
-- Any failed check raises an exception and aborts; success ends with "ALL RLS CHECKS PASSED".

begin;

-- Two throwaway users: one admin, one ordinary signed-in user.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000a001', 'rls-admin@example.test'),
  ('00000000-0000-4000-8000-00000000b002', 'rls-user@example.test');
insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-00000000a001');

-- An inactive trip that only admins should see.
insert into public.trips (id, title, start_date, end_date, price_egp, image_url, image_alt, is_active)
values ('00000000-0000-4000-8000-0000000071a1', 'Hidden trip', date '2030-01-01', date '2030-01-02', 1, '/photos/hero.jpg', 'x', false);

-- ---------------------------------------------------------------- anon
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

do $$
declare n int;
begin
  select count(*) into n from public.trips where id = '00000000-0000-4000-8000-0000000071a1';
  if n <> 0 then raise exception 'anon can see inactive trip'; end if;
  select count(*) into n from public.hero_content;
  if n <> 1 then raise exception 'anon cannot read hero'; end if;
  if private.is_admin() then raise exception 'anon reported as admin'; end if;

  begin
    insert into public.trips (title, start_date, end_date, price_egp, image_url, image_alt)
    values ('x', current_date, current_date, 1, '/a.jpg', 'x');
    raise exception 'anon insert into trips succeeded';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.hero_content set title = 'hacked';
    raise exception 'anon update of hero succeeded';
  exception when insufficient_privilege then null;
  end;

  begin
    select count(*) into n from public.admin_users;
    raise exception 'anon can read admin_users';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into storage.objects (bucket_id, name) values ('site-images', 'anon.jpg');
    raise exception 'anon storage upload succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

-- ---------------------------------------------------------------- signed-in, not admin
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000b002","role":"authenticated"}';

do $$
declare n int;
begin
  if private.is_admin() then raise exception 'non-admin reported as admin'; end if;
  select count(*) into n from public.trips where id = '00000000-0000-4000-8000-0000000071a1';
  if n <> 0 then raise exception 'non-admin can see inactive trip'; end if;

  begin
    insert into public.trips (title, start_date, end_date, price_egp, image_url, image_alt)
    values ('x', current_date, current_date, 1, '/a.jpg', 'x');
    raise exception 'non-admin insert into trips succeeded';
  exception when insufficient_privilege then null;
  end;

  update public.hero_content set title = 'hacked';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'non-admin updated hero'; end if;

  delete from public.destinations;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'non-admin deleted destinations'; end if;

  begin
    truncate public.trips;
    raise exception 'non-admin could truncate (TRUNCATE bypasses RLS)';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-00000000b002');
    raise exception 'non-admin promoted themselves';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into storage.objects (bucket_id, name) values ('site-images', 'user.jpg');
    raise exception 'non-admin storage upload succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

-- ---------------------------------------------------------------- admin
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}';

do $$
declare n int; new_id uuid; before_ts timestamptz;
begin
  if not private.is_admin() then raise exception 'admin not recognised'; end if;

  select count(*) into n from public.trips where id = '00000000-0000-4000-8000-0000000071a1';
  if n <> 1 then raise exception 'admin cannot see inactive trip'; end if;

  insert into public.trips (title, start_date, end_date, price_egp, image_url, image_alt)
  values ('Admin trip', current_date, current_date + 1, 100, 'https://example.supabase.co/storage/v1/object/public/site-images/trips/a.jpg', 'x')
  returning id into new_id;

  select updated_at into before_ts from public.trips where id = new_id;
  perform pg_sleep(0.01);
  update public.trips set price_egp = 200 where id = new_id;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'admin update failed'; end if;
  -- updated_at uses now(), which is fixed inside a transaction; just check the trigger ran without error.

  delete from public.trips where id = new_id;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'admin delete failed'; end if;

  update public.hero_content set trips_heading = 'Leaving soon';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'admin hero update failed'; end if;

  insert into storage.objects (bucket_id, name) values ('site-images', 'trips/admin.jpg');
  delete from storage.objects where bucket_id = 'site-images' and name = 'trips/admin.jpg';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'admin storage delete failed'; end if;

  begin
    insert into storage.objects (bucket_id, name) values ('some-other-bucket', 'x.jpg');
    raise exception 'admin wrote to a non-site bucket';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;

  -- Constraint checks (apply to everyone, admins included)
  begin
    update public.hero_content set primary_button_link = 'javascript:alert(1)';
    raise exception 'javascript: link accepted';
  exception when check_violation then null;
  end;
  begin
    update public.hero_content set primary_button_link = '//evil.example';
    raise exception 'protocol-relative link accepted';
  exception when check_violation then null;
  end;
  begin
    update public.hero_content set image_url = 'data:image/png;base64,AAAA';
    raise exception 'data: image url accepted';
  exception when check_violation then null;
  end;
  begin
    update public.hero_content set image_url = '//evil.example/x.jpg';
    raise exception 'protocol-relative image url accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.gallery_items (kind, image_url, alt_text, width, height)
    values ('film', '/photos/a.jpg', 'x', 10, 10);
    raise exception 'film without duration/link accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.trips (title, start_date, end_date, price_egp, image_url, image_alt)
    values ('x', date '2030-01-05', date '2030-01-01', 1, '/a.jpg', 'x');
    raise exception 'trip ending before it starts accepted';
  exception when check_violation then null;
  end;

  -- Valid links are accepted
  update public.hero_content set primary_button_link = '#request', secondary_button_link = 'https://www.instagram.com/tripit.eg/';
end $$;

reset role;

rollback;

select 'ALL RLS CHECKS PASSED' as result;
