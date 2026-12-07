-- Online bookings and Paymob payments (guest checkout).
--
-- A customer books a trip without an account. The server creates the booking with a random access token,
-- stores only its SHA-256 hash, and gives the token to the customer's browser in an HttpOnly cookie.
-- Holding that token is what "owning" the booking means.
--
-- Both tables are written only by the server with the Supabase secret key (service_role), never by the
-- browser: anon/authenticated get no access except admins, who can read them from the dashboard.
-- Card data never reaches this database; Paymob's hosted checkout collects it.

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------

create table public.bookings (
  id                uuid primary key default gen_random_uuid(),
  trip_id           uuid not null references public.trips (id) on delete restrict,
  customer_name     text not null check (char_length(customer_name) between 2 and 80),
  customer_email    text not null check (char_length(customer_email) between 3 and 254 and customer_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  customer_phone    text not null check (customer_phone ~ '^\+?[0-9]{8,15}$'),
  -- Price copied from trips.price_egp when the booking is made, so later price edits don't change it.
  amount_cents      integer not null check (amount_cents > 0),
  currency          text not null default 'EGP' check (currency = 'EGP'),
  status            text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  access_token_hash text not null check (access_token_hash ~ '^[0-9a-f]{64}$'),
  paid_at           timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index bookings_trip_idx on public.bookings (trip_id);

-- ---------------------------------------------------------------------------
-- Payments (one row per checkout attempt)
-- ---------------------------------------------------------------------------

create table public.payments (
  id                    uuid primary key default gen_random_uuid(),
  booking_id            uuid not null references public.bookings (id) on delete restrict,
  -- Our unique reference, sent to Paymob as special_reference; it comes back as order.merchant_order_id.
  reference             text not null unique check (reference ~ '^TRIPIT-[A-Za-z0-9-]{8,64}$'),
  amount_cents          integer not null check (amount_cents > 0),
  currency              text not null default 'EGP' check (currency = 'EGP'),
  status                text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  paymob_intention_id   text,
  -- The intention's client_secret, kept so a retry within the hour reuses the same checkout instead of
  -- opening a second one (which could be paid twice). Never returned to anyone but the booking's owner.
  paymob_client_secret  text,
  paymob_order_id       bigint,
  -- Unique: the same Paymob transaction can never be applied twice.
  paymob_transaction_id bigint unique,
  failure_reason        text check (char_length(failure_reason) <= 200),
  processed_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index payments_booking_idx on public.payments (booking_id, created_at desc);

create trigger set_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Access: server only (service_role bypasses RLS); admins may read
-- ---------------------------------------------------------------------------

alter table public.bookings enable row level security;
alter table public.payments enable row level security;

revoke all on table public.bookings, public.payments from anon, authenticated;
grant select on table public.bookings, public.payments to authenticated;
-- The server (secret key = service_role) needs explicit grants: newer projects don't add them automatically.
grant select, insert, update on table public.bookings, public.payments to service_role;
grant select on table public.trips to service_role;

create policy "Admins can read bookings" on public.bookings
  for select to authenticated using ((select private.is_admin()));
create policy "Admins can read payments" on public.payments
  for select to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Apply a verified Paymob transaction (called by the webhook after HMAC + amount checks)
-- ---------------------------------------------------------------------------
-- Runs in one transaction with row locks, so concurrent or repeated callbacks for the same payment are
-- applied at most once. Only service_role may call it.
--
-- Returns one of:
--   'paid'        payment and booking marked paid
--   'failed'      payment marked failed
--   'duplicate'   this transaction (or a final result for this payment) was already recorded: nothing changed
--   'not_found'   no payment with this reference
--   'mismatch'    amount/currency don't match what we charged: nothing changed

create or replace function public.apply_paymob_transaction(
  p_reference      text,
  p_transaction_id bigint,
  p_order_id       bigint,
  p_amount_cents   integer,
  p_currency       text,
  p_success        boolean,
  p_failure_reason text
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  pay public.payments%rowtype;
begin
  select * into pay from public.payments where reference = p_reference for update;
  if not found then
    return 'not_found';
  end if;

  if pay.amount_cents <> p_amount_cents or pay.currency <> p_currency then
    return 'mismatch';
  end if;

  -- Already final (paid, or failed by this very transaction) -> idempotent no-op.
  if pay.status = 'paid' or pay.paymob_transaction_id = p_transaction_id then
    return 'duplicate';
  end if;

  -- The same Paymob transaction recorded on another payment row (should never happen).
  if exists (select 1 from public.payments where paymob_transaction_id = p_transaction_id) then
    return 'duplicate';
  end if;

  if p_success then
    update public.payments
       set status = 'paid', paymob_transaction_id = p_transaction_id, paymob_order_id = p_order_id,
           failure_reason = null, processed_at = now()
     where id = pay.id;

    update public.bookings
       set status = 'paid', paid_at = coalesce(paid_at, now())
     where id = pay.booking_id and status <> 'paid';

    return 'paid';
  end if;

  -- A failed attempt can be retried on Paymob's page; a later success still wins.
  update public.payments
     set status = 'failed', paymob_transaction_id = p_transaction_id, paymob_order_id = p_order_id,
         failure_reason = left(p_failure_reason, 200), processed_at = now()
   where id = pay.id;

  return 'failed';
end;
$$;

revoke all on function public.apply_paymob_transaction(text, bigint, bigint, integer, text, boolean, text) from public, anon, authenticated;
grant execute on function public.apply_paymob_transaction(text, bigint, bigint, integer, text, boolean, text) to service_role;
