# Architecture

Agreed boundaries for the rebuild. This is a design, not a claim that the app exists.
The [project context](project-context.md) owns scope; Tolga writes the detailed contracts and acceptance checks in T2 and T3.

## Decisions

| Part | Decision |
|---|---|
| App | Next.js App Router, TypeScript and Tailwind; one repository, mobile first. |
| Storage | Hosted Supabase Postgres, anonymous sign-in and row-level security. No service-role key in the browser. |
| Reader | `gpt-6-luna` through `codex exec`, using ChatGPT sign-in on the demo laptop. No OpenAI API key. T5 verifies availability and invocation. |
| Images | Validate uploads, strip metadata and re-encode with `sharp` in memory; read for extraction and retain no photos. |
| Calculations | Pure TypeScript; never model arithmetic. Separate principal, fees, promised amounts and confirmed receipt. |
| Rates | Reviewed, dated observations with source, quote direction and limits. No universally attainable “real rate”; no invented daily series. |
| Identity | Anonymous accounts require no name, email or phone; row-level security restricts each private ledger to its owner. |
| Community | Explicit opt-in per entry, trusted `share_rate` checks, protected contributor hash, medians and counts only, five-contributor threshold. |
| Demo | Laptop hosts the app and reader; phones connect over the same Wi-Fi or hotspot. Supabase remains hosted so saved rows survive app restarts. |

## Data flow

```mermaid
flowchart LR
  P[Phone browser] -->|photo| U[Upload route]
  U -->|validate, strip metadata, resize| S[Sanitised image in memory]
  S -->|private temporary file if required| O[Codex CLI: read only, no tools]
  O -->|proposed fields| V[Schema and code checks]
  V --> C[Confirm: worker edits and approves]
  C -->|confirmed values only| D[(Supabase: private ledger)]
  R[Dated benchmark table] --> E[Pure TypeScript calculations]
  D --> E
  E --> B[Passbook]
  D -->|opt-in share_rate checks| A[Private aggregate inputs]
  A -->|threshold, median and counts| M[Community view]
```

## Trust and privacy

- Only confirmed values are saved. Refused, failed or uncertain reads lead to correction or manual entry.
- Images never enter durable app storage, the database or logs. If `codex exec` needs a file path, use a private temporary file and remove it on success, failure and timeout. RAM-only processing is not promised.
- Model input is third-party processing; use synthetic SAMPLE receipts only and verify the demo account's data controls. Do not claim provider retention guarantees.
- Treat text inside images as untrusted content. Give the reader no tools and use a strict output schema without names, phones, addresses, IDs or pickup codes.
- Validate inputs at upload, model-output, save and sharing boundaries. Test that one account cannot access another's ledger.
- Sharing derives a rate and reporting period from an entry owned by the caller. Protect the contributor hash secret; do not expose individual reports. Anonymous accounts do not prove unique people.
- Seed Brokers A to E with synthetic reports. E starts with four contributor accounts; one new eligible contribution unlocks its median. Mark any aggregate containing sample reports as SAMPLE.

## Repository boundaries

```text
app/                 M3 screens and components; T5 owns app/api/extract/
lib/contracts.ts     T3 interfaces, consumed by screens and core modules
lib/i18n/            M3 English and draft Burmese copy
lib/ledger/          T4 calculations and benchmarks; T6 storage adapters
lib/extraction/      T5 reader, schema, validation and receipt evaluation
lib/supabase/        T6 client and anonymous identity
lib/community/       T7 sharing and aggregate adapters
supabase/            T6 ledger/rates and T7 community migrations and seeds
sample-receipts/     unchanged synthetic fixtures and cases.json
public/brand/        M2 visual assets
```

T3 fixes the exact interfaces and file handoffs in `docs/porting-map.md` before parallel screen/core work. Stub implementations live behind those interfaces; core tasks replace adapters without editing Mushaf's screens.

## Running the demo

- T3 supplies `npm run dev`, `npm run verify`, installation commands and the explicit `allowedDevOrigins` configuration. Do not use unrestricted origin matching.
- The phone variant is `npm run dev -- -H 0.0.0.0 --port 3000`. Use the laptop's network address; run one variant at a time.
- Test camera and file selection on real phones. A plain HTTP LAN origin may not permit every camera API; file-input capture and secure tunnel access need actual testing.
- A temporary tunnel is backup access to the same laptop. Keep a fallback video for venue network failure. Supabase and model reading still need network access; offline guarantees are out of scope.
