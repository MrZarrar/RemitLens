create table if not exists public.community_brokers (
  key text primary key,
  label text not null,
  is_sample boolean not null default true
);
alter table public.community_brokers enable row level security;
drop policy if exists "anyone reads brokers" on public.community_brokers;
create policy "anyone reads brokers" on public.community_brokers for select using (true);
revoke all on public.community_brokers from public, anon, authenticated;
grant select on public.community_brokers to anon, authenticated;

create table if not exists public.community_reports (
  id bigint generated always as identity primary key,
  broker_key text not null references public.community_brokers(key),
  week_start date not null,
  rate_got numeric(6,1) not null check (rate_got between 50 and 250),
  contributor_hash text not null,
  is_sample boolean not null default false,
  constraint community_worker_week unique (broker_key, week_start, contributor_hash)
);
alter table public.community_reports enable row level security;
revoke all on public.community_reports from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.community_secret (
  id boolean primary key default true check (id),
  secret text not null
);
revoke all on private.community_secret from public, anon, authenticated;
insert into private.community_secret (secret)
select encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex')
where not exists (select 1 from private.community_secret)
on conflict (id) do nothing;

create or replace function public.share_rate(entry_id uuid, broker_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  worker uuid := auth.uid();
  entry public.entries%rowtype;
  rate numeric;
  hashed text;
begin
  if worker is null then raise exception 'Sign in to share a rate'; end if;
  select e.* into entry from public.entries e where e.id = entry_id and e.user_id = worker;
  if not found then raise exception 'Entry unavailable'; end if;
  if not exists (select 1 from public.community_brokers b where b.key = share_rate.broker_key) then
    raise exception 'Unknown broker';
  end if;

  rate := pg_catalog.round(coalesce(entry.kyat_received, entry.kyat_promised) / entry.baht_paid, 1);
  if rate is null or rate not between 50 and 250 then raise exception 'Rate outside supported range'; end if;

  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
    worker::text || ':' || share_rate.broker_key || ':' || s.secret, 'UTF8')), 'hex')
    into strict hashed from private.community_secret s where s.id;

  insert into public.community_reports (broker_key, week_start, rate_got, contributor_hash, is_sample)
  values (share_rate.broker_key, pg_catalog.date_trunc('week', entry.sent_on::timestamp)::date,
          rate, hashed, entry.source = 'sample')
  on conflict on constraint community_worker_week do update
    set rate_got = excluded.rate_got, is_sample = excluded.is_sample;
end $$;
revoke all on function public.share_rate(uuid, text) from public, anon;
do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    revoke execute on function public.share_rate(uuid, text) from service_role;
  end if;
end $$;
grant execute on function public.share_rate(uuid, text) to authenticated;

create or replace function public.community_rates() returns table (
  broker_key text, label text, median_rate numeric, reports int, workers int,
  first_week date, last_week date, has_sample boolean
)
language sql stable security definer set search_path = '' as $$
  select r.broker_key, b.label,
         case when count(distinct r.contributor_hash) >= 5 then
           round((percentile_cont(0.5) within group (order by r.rate_got))::numeric, 1) end,
         count(*)::int, count(distinct r.contributor_hash)::int,
         min(r.week_start), max(r.week_start), bool_or(r.is_sample)
  from public.community_reports r join public.community_brokers b on b.key = r.broker_key
  where r.week_start >= current_date - 30
  group by r.broker_key, b.label;
$$;
revoke all on function public.community_rates() from public;
grant execute on function public.community_rates() to anon, authenticated;
