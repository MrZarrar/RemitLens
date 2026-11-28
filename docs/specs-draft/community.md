# Community data and privacy (T11)

**Owner:** Tolga · **Status:** implemented in T22, 26 November 2026 · **Demo data:** five seeded sample brokers

How confirmed transfers become a shared view of broker rates without exposing anyone. Builds on [`architecture.md`](architecture.md), [`data-model.md`](data-model.md) and [`design.md`](design.md).

## Why this needs care

Many users are undocumented or in a precarious legal position. Myanmar's 25% rule gives remittance data political weight, and hundi is illegal in Myanmar. A leaked or subpoenaed database must reveal as little as possible, about workers and about brokers.

## Rules

1. **Sharing is opt-in, per entry.** The confirm screen has a "Share this rate anonymously" switch, off by default. Nothing reaches the community view unless the worker turns it on.
2. **Share a rate, not a transfer.** A report holds the broker label, the rate got (kyat per baht, one decimal) and the week. No amounts, no exact date, no fee, no user id.
3. **Count people, not reports.** A broker appears only when **at least 5 different workers** have reported it in the last 30 days. Five transfers from one worker are still one worker.
4. **One voice per worker.** Each worker counts at most once per broker per week; a newer report replaces the older one.
5. **Show the median and the counts only.** No individual reports, minimum, maximum or spread, since extremes can point to a person.
6. **Numbers, never accusations.** Labels are "Median rate paid", "reports" and the period. Never "cheat", "scam", "worst" or a warning colour. Brokers are sorted by median rate. A broker under the threshold shows "Not enough reports yet" and no rate.
7. **Never store compliance.** No field anywhere records wages, the 25% rule, legal status, channel legality or location.
8. **Photos never enter community data.** They are read once and discarded (T19, T20; see [`extraction.md`](extraction.md)).

## Broker labels

A worker's own nickname ("Market") can't be compared across workers. The community view needs one shared label per broker.

- **Demo:** brokers A to E, seeded and marked as sample data, as the community screen does now.
- **Real use (after the hackathon):** a partner migrant-worker organisation keeps the list of brokers for its area, with neutral labels. The worker picks from that list when sharing. The partner decides whether real business names are ever shown. We don't decide that alone, because naming a broker carries legal and safety risk for the broker as well as the worker.

## Storage and access

The tables and functions are in [`supabase/migrations/20261126180000_community.sql`](../supabase/migrations/20261126180000_community.sql); the sample brokers and reports are in [`supabase/seed.sql`](../supabase/seed.sql).

- **`community_brokers`:** the shared broker list (Broker A to E for the demo, all marked sample). Anyone can read it.
- **`community_reports`:** one row per worker, broker and week: broker key, Monday of the week, rate got (one decimal), a contributor hash and a sample flag. No user id, no entry id, no amount, no exact date. Neither app role can read or write it directly.
- **Sharing:** after a saved entry reaches Supabase, Confirm calls `share_rate(entry_id, broker_key)`. The database loads that entry only if it belongs to the signed-in worker, works out the rate and the week itself, and refuses rates outside 50–250 and unknown brokers. So the browser can't send made-up numbers, only point at one of its own entries. A report made from the sample receipt stays marked as sample.
- **Contributor hash:** SHA-256 of the worker's id, the broker key and a random secret kept in a `private` schema that the API can't reach. It lets the database count different workers and keep one report per worker per broker per week (a newer report replaces the older one), without storing who they are. Because the broker is part of the hash, one worker's reports for two brokers can't be linked.
- **Why the secret is in the database:** the spec first put it in a server-side setting, but the app has no server key, so the hash is made inside Postgres. Someone holding a copy of the reports table alone still can't link reports to workers. Someone holding the whole database could, but they would already hold each worker's ledger, which says more.
- **Reading:** the community screen calls `community_rates()`, which anyone may run. For each broker with reports in the last 30 days it returns the label, the number of reports and of different workers, the first and last week, and whether sample data is included. It returns a median only when at least **5 different workers** have reported (`MIN_WORKERS` in `lib/community.ts` matches). It never returns individual reports. If Supabase isn't set up or can't be reached, the screen shows the same sample data from `lib/sample-data.ts`.
- **Demo:** Broker E is seeded with 4 workers, so it shows "Not enough reports yet". Saving the sample receipt with "Share this rate anonymously" on and Broker E chosen makes a fifth worker, and E's median appears.

## Bad or fake reports

We can't check that a report is genuine (see [`extraction.md`](extraction.md), rule 6). The rules limit the damage instead: the median ignores a few extreme values, one worker counts once per week, and rates outside 50–250 are refused. A coordinated group could still move a median; that is a known limit for a prototype. Anonymous sign-ins make it easier: one person could open five anonymous accounts and unlock a broker on their own. Real use needs more than this, for example a sign-in check (Supabase supports CAPTCHA on anonymous sign-ins) or accounts vouched for by the partner organisation.

## Retention and deletion

- The community screen ignores weeks that started more than 30 days ago. Deleting reports after 90 days is not built yet; it needs a scheduled job.
- A worker can delete their ledger at any time (row-level security allows it). Their shared reports carry no user id, so they can't be traced back to delete individually; this is said on the share switch.

## What the pitch may say

- "Rates are shared only if the worker chooses, and a broker appears only after five different workers report it."
- "We store no names, phone numbers, photos, wages or locations."
- Not: "fully anonymous" or "untraceable". We reduce risk; we don't eliminate it.

## Open

- Who the partner organisation is (see extension E1).
