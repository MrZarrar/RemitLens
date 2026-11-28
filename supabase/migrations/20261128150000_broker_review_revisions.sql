-- Keep the public review ID stable and expose the edit revision only to the owner.
alter table private.broker_reviews
  add column if not exists revision uuid not null default pg_catalog.gen_random_uuid();

-- Replace the old write signature so clients cannot edit using only the public ID.
drop function if exists public.publish_broker_review(text, boolean, text, text, text, text, uuid);
drop function if exists public.my_broker_review(text);

create or replace function public.my_broker_review(p_broker_key text)
returns table (review_id uuid, payment text, timing text, fees text, note text, revision uuid)
language sql stable security definer set search_path = '' as $$
  select r.review_id, r.payment, r.timing, r.fees, r.note, r.revision
  from private.broker_reviews r
  where r.broker_key = p_broker_key and r.owner_hash = private.broker_review_owner(p_broker_key);
$$;
revoke all on function public.my_broker_review(text) from public, anon, authenticated, service_role;
grant execute on function public.my_broker_review(text) to authenticated;

create or replace function public.publish_broker_review(
  p_broker_key text, p_publish boolean, p_payment text, p_timing text, p_fees text, p_note text,
  p_expected_review_id uuid, p_expected_revision uuid
)
returns table (review_id uuid, payment text, timing text, fees text, note text, revision uuid)
language plpgsql security definer set search_path = '' as $$
declare
  hashed text := private.broker_review_owner(p_broker_key);
  clean_note text;
  contact_text text;
begin
  if p_publish is distinct from true then
    raise exception 'review_consent' using errcode = '22023';
  end if;
  if not exists (select 1 from public.community_brokers b where b.key = p_broker_key) then
    raise exception 'review_broker' using errcode = '22023';
  end if;
  if p_payment not in ('as_agreed', 'different')
      or p_timing not in ('on_time', 'late', 'not_arrived')
      or p_fees not in ('clear', 'unclear', 'unexpected') then
    raise exception 'review_choices' using errcode = '22023';
  end if;

  if p_note is not null then
    if pg_catalog.char_length(p_note) > 300 then
      raise exception 'review_length' using errcode = '22023';
    end if;
    clean_note := normalize(pg_catalog.replace(p_note, E'\r\n', E'\n'), NFC);
    -- Keep ordinary line breaks and shaping characters. Reject controls that can reorder or hide text.
    if clean_note ~ U&'[\0001-\0008\000B-\001F\007F-\009F\061C\200E\200F\202A-\202E\2066-\2069]' then
      raise exception 'review_characters' using errcode = '22023';
    end if;
    clean_note := nullif(pg_catalog.regexp_replace(
      clean_note, U&'^[[:space:]\00A0\2000-\200B\202F\205F\3000\FEFF]+|[[:space:]\00A0\2000-\200B\202F\205F\3000\FEFF]+$', '', 'g'), '');
    if pg_catalog.char_length(clean_note) > 300 then
      raise exception 'review_length' using errcode = '22023';
    end if;
    if clean_note is not null then
      -- Check a compatibility-normalized copy for common links, emails and phone formats.
      contact_text := pg_catalog.translate(normalize(clean_note, NFKC),
        U&'၀၁၂၃၄၅၆၇၈၉႐႑႒႓႔႕႖႗႘႙๐๑๒๓๔๕๖๗๘๙\00AD\200B\200C\200D\2060\FEFF',
        '012345678901234567890123456789');
      if contact_text ~* '(https?://|www[.]|[[:alnum:]_.%+-]+@[[:alnum:]-]+|[[:alnum:]-]+[.](com|net|org|io|me|info|biz|co|mm|th)([^[:alnum:]]|$))'
          or contact_text ~ '([0-9][[:space:]().+/-]*){6}[0-9]' then
        raise exception 'review_contact' using errcode = '22023';
      end if;
    end if;
  end if;
  if num_nonnulls(p_payment, p_timing, p_fees) = 0 and coalesce(clean_note, '') !~ '[[:alpha:]]' then
    raise exception 'review_empty' using errcode = '22023';
  end if;

  if (p_expected_review_id is null) <> (p_expected_revision is null) then
    raise exception 'review_changed' using errcode = 'P0002';
  end if;

  if p_expected_review_id is null then
    -- An identical retry is safe. A different draft must read the saved review before editing.
    return query
      insert into private.broker_reviews as r (broker_key, owner_hash, payment, timing, fees, note)
      values (p_broker_key, hashed, p_payment, p_timing, p_fees, clean_note)
      on conflict on constraint broker_reviews_owner do update
        set payment = excluded.payment, timing = excluded.timing, fees = excluded.fees, note = excluded.note
        where (r.payment, r.timing, r.fees, r.note) is not distinct from
              (excluded.payment, excluded.timing, excluded.fees, excluded.note)
      returning r.review_id, r.payment, r.timing, r.fees, r.note, r.revision;
  else
    return query
      update private.broker_reviews r
        set payment = p_payment, timing = p_timing, fees = p_fees, note = clean_note,
            revision = case
              when (r.payment, r.timing, r.fees, r.note) is not distinct from
                   (p_payment, p_timing, p_fees, clean_note) then r.revision
              else pg_catalog.gen_random_uuid()
            end
      where r.broker_key = p_broker_key and r.owner_hash = hashed and r.review_id = p_expected_review_id
        -- An identical retry returns the current revision without changing it.
        and (r.revision = p_expected_revision or (r.payment, r.timing, r.fees, r.note) is not distinct from
             (p_payment, p_timing, p_fees, clean_note))
      returning r.review_id, r.payment, r.timing, r.fees, r.note, r.revision;
  end if;
  if not found then
    raise exception 'review_changed' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.publish_broker_review(text, boolean, text, text, text, text, uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.publish_broker_review(text, boolean, text, text, text, text, uuid, uuid) to authenticated;
