create table if not exists public.entries (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  sent_on       date not null,
  baht_paid     numeric(10,2) not null check (baht_paid > 0),
  fee_baht      numeric(8,2)  not null default 0 check (fee_baht >= 0),
  kyat_promised numeric(12,0) check (kyat_promised > 0),
  kyat_received numeric(12,0) check (kyat_received >= 0),
  broker_alias  text check (char_length(broker_alias) <= 40),
  source        text not null default 'manual' check (source in ('photo', 'manual', 'sample')),
  created_at    timestamptz not null default now(),
  check (kyat_promised is not null or kyat_received is not null)
);

alter table public.entries enable row level security;
drop policy if exists "own entries" on public.entries;
create policy "own entries" on public.entries for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.rates (
  id            bigint generated always as identity primary key,
  kind          text not null check (kind in ('border', 'bank_worker', 'cbm_online', 'cbm_reference')),
  kyat_per_baht numeric(10,4) not null check (kyat_per_baht > 0),
  quoted_as     text not null,
  effective_on  date not null,
  date_note     text,
  source_name   text not null,
  source_url    text not null,
  retrieved_on  date not null,
  unique (kind, effective_on)
);

alter table public.rates enable row level security;
drop policy if exists "anyone reads rates" on public.rates;
create policy "anyone reads rates" on public.rates for select to anon, authenticated using (true);

revoke all on public.entries from authenticated;
grant select, insert, update, delete on public.entries to authenticated;
revoke all on public.entries from anon;
revoke all on public.rates from public, anon, authenticated;
grant select on public.rates to anon, authenticated;

-- Hosted Supabase can also grant table privileges to its service role by default.
do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    revoke all on public.rates from service_role;
  end if;
end $$;
