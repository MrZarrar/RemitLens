# Data model and calculations (T09)

**Owner:** Tolga · **Status:** spec 24 November 2026, built 26 November · **Built in:** T21 (storage, rate engine, passbook) · **Tested in:** T24 and `supabase/ledger.test.ts`

What the ledger stores, and every number the app shows. Builds on [`architecture.md`](architecture.md), [`design.md`](design.md), [`extraction.md`](extraction.md) and the rate research in [`research/exchange-rates.md`](research/exchange-rates.md). Community data is T11 and is not defined here.

## Rules

1. **Store only confirmed values.** A row is written only when the worker presses Save.
2. **Calculations are code, never AI.** Pure functions in `lib/ledger/calc.ts`, covered by Vitest. Compute in full precision and round only for display.
3. **Every benchmark carries its date and source.** A difference is "difference from the border rate (report of 5 Nov 2026)", never "money stolen" or "broker profit".
4. **Keep the principal and the fee apart.** `bahtPaid` is always the principal; the fee is its own column. Extraction splits them before the worker sees the form.
5. **Don't store what we don't need:** no names, phone numbers, recipients, pickup codes, locations, wages, legal status, or whether a worker met the 25% rule. No photos.

## Tables (Supabase Postgres)

### `entries`: one row per confirmed transfer

```sql
create table entries (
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

alter table entries enable row level security;
create policy "own entries" on entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
```

- `user_id` comes from Supabase anonymous sign-in: no email, phone or name.
- `kyat_received` is `null` until the worker knows what arrived. `0` is allowed: it records money that never arrived.
- `broker_alias` is the worker's own word ("Market", "Shop near work"). It is private to the worker and can't be compared across workers; T11 decides how the community view names brokers.
- `source` records how the values got there. `photo` still means the worker confirmed them.

### `rates`: dated benchmarks, read-only for the app

```sql
create table rates (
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

alter table rates enable row level security;
create policy "anyone reads rates" on rates for select using (true);
```

Written only by migrations and the seed script. `quoted_as` keeps the original wording, because sources quote in both directions (research §5).

**Seed rows** (from `research/exchange-rates.md`; add more dated observations the same way):

| kind | kyat_per_baht | quoted_as | effective_on | date_note | Source |
|---|---:|---|---|---|---|
| `border` | 147.0588 | 680 THB per 100,000 MMK | 2026-11-05 | "This week" in a report published 5 Nov 2026; exact day unstated | [Irrawaddy, via CRPH Support Group](https://www.crphsupportgroup.no/post/kyat-slump-disrupts-thai-border-trade-as-import-costs-rise) |
| `bank_worker` | 132 | 132 MMK per THB | 2026-11-17 | | [CB Bank](https://www.cbbank.com.mm/en/online-trading-platform) |
| `cbm_online` | 125.30 | 125.30 MMK per THB | 2026-11-05 | | [CBM platform PDF](https://www.cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%285-11-2026%29_0.pdf) |
| `cbm_reference` | 62.13 | 62.13 MMK per THB | 2026-11-17 | Reference series, not an attainable rate | [CBM](https://forex.cbm.gov.mm/index.php/fxrate) |

The app's default benchmark is `border`, as in `design.md`. `bank_worker` is shown as context on the rate scale. `cbm_reference` is never used as a benchmark for a worker's payout.

## Calculations (`lib/ledger/calc.ts`)

**Symbols:** `P` baht paid (principal) · `F` fee in baht · `Kp` kyat promised · `Kr` kyat received · `K` = `Kr` if known, otherwise `Kp` · `B` benchmark in kyat per baht.

| Function | Formula | Shown as | Exists today? |
|---|---|---|---|
| `rateGot` | `K ÷ P` | "Rate you got" | Yes |
| `differenceKyat` | `P × B − K` | "Difference from the border rate" (the rate alone) | Yes |
| `differencePercent` | `(P × B − K) ÷ (P × B) × 100` | The same, as a percentage | Yes |
| `feeKyat` | `F × B` | The fee, in kyat | New |
| `totalDifferenceKyat` | `(P + F) × B − K` | The whole cost: rate difference plus fee | New |
| `totalDifferencePercent` | `((P + F) × B − K) ÷ ((P + F) × B) × 100` | The same, as a percentage | New |
| `deliveryGapKyat` | `Kp − Kr`, only when both are known | "Promised but not received" | New |
| `pickBenchmark` | See below | The benchmark and its date | New |
| `passbookTotals` | See below | The passbook cover | New |
| `mandatoryPortionScenario` | See below | An explainer, never stored | New |

**Edge rules.**
- `P ≤ 0`, or any input missing or not finite: return `null`. The screen then shows the rate without a difference.
- A negative difference is kept and shown as "more than the border rate".
- When `K` is `Kp` (not yet received), the screen adds "promised, not yet confirmed".
- No benchmark found: show `rateGot` only, with no difference or percentage.

**`pickBenchmark(rates, kind, sentOn)`.** Take the latest row of that kind dated on or before `sentOn`. If there is none, take the earliest row up to 7 days after it. Otherwise return `null`. The screen always shows the benchmark's date. Mark it "older benchmark" if it is more than 31 days before `sentOn`. Never interpolate between rows.

**`passbookTotals(entries, rates)`.**
- Baht sent = `Σ P`. Fees = `Σ F`, shown separately when above zero.
- Kyat received = `Σ Kr`, confirmed entries only. Kyat promised, not yet confirmed = `Σ Kp` for entries without `Kr`.
- Difference = the sum of each entry's `totalDifferenceKyat`, each with its own dated benchmark. Today's passbook uses one benchmark and ignores fees; this replaces that. The function returns both sums (`rateDifferenceKyat` without fees, `totalDifferenceKyat` with them), so the screen can follow whichever Mushaf agrees.
- Entries with no benchmark are counted in `entriesWithoutBenchmark`, not guessed.
- Average rate = `Σ K ÷ Σ P` over entries with both values.

**`mandatoryPortionScenario({ baht, share = 0.25, officialRate, comparisonRate })`.** Returns the portion in baht, the kyat at each rate, and the difference. It is only for an explainer card or the pitch, with rates from the `rates` table and their sources. Say "reported": research found the online rate is reported for the mandatory 25%, but not proven to apply to every transfer. It never reads or stores anyone's wages or compliance.

## Worked examples (use as tests)

| Case | Inputs | Results |
|---|---|---|
| Research example | P 6,000 · F 0 · K 720,000 · B 135 | rate got 120 · difference 90,000 · 11.11% |
| Got more than the benchmark | P 6,000 · F 0 · K 900,000 · B 135 | difference −90,000 · −11.11% |
| With a fee and a delivery gap | P 4,000 · F 50 · Kp 560,000 · Kr 556,000 · B 147.0588 | rate got 139.00 · rate difference 32,235 (5.48%) · fee 7,353 kyat · total difference 39,588 (6.65%) · delivery gap 4,000 |
| 25% scenario | 6,000 baht · share 25% · online 125.30 · border 147.0588 | portion 1,500 baht · 187,950 vs 220,588 kyat · difference 32,638 |

The first two match the tests Mushaf already wrote in `lib/ledger/calc.test.ts`; those stay as they are.

## What T21 built

- `lib/ledger/calc.ts`: the new functions. The three existing functions keep their names and behaviour, so the earlier screens and tests didn't change.
- `Entry` in `lib/demo-entries.ts`: `kyatReceived` is `number | null`, and `source` is added.
- `lib/ledger/store.ts` saves and loads entries and rates through `lib/supabase/client.ts`. The first save or load signs the worker in anonymously. If Supabase isn't configured or can't be reached, the entry is kept in session storage for that visit and the passbook says so; if the rates table is empty, the sample rates are used.
- Passbook: one benchmark per entry from `pickBenchmark`, and totals from `passbookTotals`.
- `supabase/migrations/` holds the tables above, plus table grants: signed-in workers may read and write `entries` (row-level security limits them to their own rows), and anyone may only read `rates`. `supabase/seed.sql` holds the four rates. `npm run db:setup` applies both and can be run again safely.
- `supabase/ledger.test.ts` runs the migration on an in-memory Postgres (PGlite) and checks that one worker can't read, change or delete another's rows. The same checks passed against the real project on 26 November.

## Needs Mushaf's agreement

`design.md` says the passbook difference is "baht paid × benchmark − kyat received", so it leaves fees out. This spec proposes that the **passbook cover total includes fees** (`totalDifferenceKyat`), because the fee is part of what the worker lost. The confirm screen keeps the rate-only difference and shows the fee on its own line. If Mushaf prefers the current wording, T21 keeps fees out of the total and shows them as a separate total.
