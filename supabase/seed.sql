insert into public.rates (kind, kyat_per_baht, quoted_as, effective_on, date_note, source_name, source_url, retrieved_on)
values
  ('border', 147.0588, '680 THB per 100,000 MMK', '2026-11-05', '"This week" in a report published 5 Nov 2026; exact day unstated', 'Irrawaddy, via CRPH Support Group', 'https://www.crphsupportgroup.no/post/kyat-slump-disrupts-thai-border-trade-as-import-costs-rise', '2026-11-17'),
  ('bank_worker', 132, '132 MMK per THB', '2026-11-17', null, 'CB Bank', 'https://www.cbbank.com.mm/en/online-trading-platform', '2026-11-17'),
  ('cbm_online', 125.30, '125.30 MMK per THB', '2026-11-05', null, 'CBM platform PDF', 'https://www.cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%285-11-2026%29_0.pdf', '2026-11-17'),
  ('cbm_reference', 62.13, '62.13 MMK per THB', '2026-11-17', 'Reference series, not an attainable rate', 'CBM', 'https://forex.cbm.gov.mm/index.php/fxrate', '2026-11-17'),
  ('border', 156.25, '640 THB per 100,000 MMK', '2026-11-26', 'Same-day Mae Sot border-market report; exact time, operator and fees unstated', 'Democratic Voice of Burma (DVB)', 'https://burmese.dvb.no/post/519111', '2026-11-28'),
  ('bank_worker', 136, 'THB : MMK 136', '2026-11-28', null, 'Myanma Tourism Bank', 'https://mtb.com.mm/', '2026-11-28'),
  ('cbm_online', 125.30, '(MMK/THB) 125.30', '2026-11-27', null, 'CBM FX Market Online Trading Platform Data', 'https://www.cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%2827-11-2026%29.pdf', '2026-11-28'),
  ('cbm_reference', 61.89, '61.89 MMK per THB', '2026-11-27', 'Reference series, not an attainable rate', 'CBM', 'https://forex.cbm.gov.mm/api/history/27-11-2026', '2026-11-28')
on conflict (kind, effective_on) do nothing;

insert into public.community_brokers (key, label, is_sample) values
  ('broker-a','Broker A',true), ('broker-b','Broker B',true), ('broker-c','Broker C',true),
  ('broker-d','Broker D',true), ('broker-e','Broker E',true)
on conflict do nothing;

-- Spread invented workers across four Mondays. Returning workers report one week later.
with brokers(letter, median, workers, reports) as (values
  ('a',146.2,12,21), ('b',144.8,9,14), ('c',141.5,6,9), ('d',138.9,5,6), ('e',143.0,4,4)
)
insert into public.community_reports (broker_key, week_start, rate_got, contributor_hash, is_sample)
select 'broker-' || letter,
       date '2026-11-02' + 7 * ((i % workers + i / workers) % 4),
       median + (i - (reports - 1) / 2.0) * 0.2,
       'sample-' || letter || '-' || lpad((1 + i % workers)::text, 2, '0'), true
from brokers cross join lateral generate_series(0, reports - 1) as report(i)
on conflict do nothing;
