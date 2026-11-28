-- Summarize the current published rows independently of public review pagination.
create or replace function public.broker_review_summaries()
returns table (broker_key text, total int, positive int, negative int, issues int)
language sql stable security definer set search_path = '' as $$
  select r.broker_key, count(*)::int,
         count(*) filter (where r.favorable and r.adverse is not true)::int,
         count(*) filter (where r.adverse)::int,
         count(*) filter (where r.issue)::int
  from (
    select broker_key,
           payment = 'as_agreed' or timing = 'on_time' or fees = 'clear' as favorable,
           payment = 'different' or timing in ('late', 'not_arrived') or fees in ('unclear', 'unexpected') as adverse,
           payment = 'different' or timing = 'not_arrived' as issue
    from private.broker_reviews
  ) r
  group by r.broker_key;
$$;

revoke all on function public.broker_review_summaries() from public, anon, authenticated, service_role;
grant execute on function public.broker_review_summaries() to anon, authenticated;
