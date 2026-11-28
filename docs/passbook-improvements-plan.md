# Passbook improvements implementation plan

Goal: complete the private transfer lifecycle and the nine improvements requested by Mushaf, on one branch with separate commits.
Architecture: reuse the existing ledger fields, RLS and session fallback. Add explicit storage mutations with no silent cloud-to-local mutation fallback; client-only calculator/export/privacy controls. Keep community adapters, reports and migrations untouched.
Stack: existing Next.js, React, TypeScript, Supabase, Vitest and Playwright; no new dependencies.

Explicit handoff: Mushaf commissioned this task, including necessary changes to ledger storage/helpers, i18n, package verification alias and screens. No concurrent ownership of those edits is assumed. Tolga's community work is excluded.

## Commit sequence and acceptance

1. [x] Add the missing verify alias and pure entry status/validation with tests. Status distinguishes awaiting, received and less than promised; zero is known, invalid numbers/dates are rejected.
2. [x] Add update/delete for local and cloud entries, with failure/ownership tests. Cloud failures must never silently create local edits/deletes; existing RLS applies; no community rows changed.
3. [x] Add passbook detail, edit/delete and mark-received flows. Explicit deletion confirmation; empty state after last deletion; readonly sample preview; accessible dialog, bilingual labels and save errors.
4. [x] Show principal, fee, total paid, promised/received amounts and dated benchmark context. Cover comparison includes fees and labels provisional/missing-rate coverage; Confirm separates rate-only comparison and fee. No claim of recoverable loss.
5. [x] Protect filled Confirm drafts with leave confirmation, browser-unload guard and visible save/share failures/session-only storage. No persisted drafts or extra personal data.
6. [x] Add before-send calculator with positive quoted rate, principal and explicit fee. Results are estimates, no saving/reader calls/provider recommendation.
7. [x] Add selected-entry CSV export with worker-entered/not-official-proof warning, SAMPLE labels, no private nicknames/account IDs, spreadsheet-formula-safe cells and explicit download consent.
8. [x] Rename Photo navigation to Add payment, add text receipt statuses and hide-amounts controls on passbook/calculator/Confirm. Hide actual DOM values/labels while hidden, retain no exported-file privacy promise.
9. [x] Run available verify/review/privacy and 390x844 English/Burmese browser checks; record remaining handoff checks below. Existing fonts/green/indigo/amber visual system and reduced-motion behavior retained.

Validation: tests first per behavior, then npm run verify before each implementation commit. Browser storage tests use synthetic session-only entries; cloud mutation mocks plus RLS database tests cover access isolation. Live hosted mutation, live AI accuracy and native-speaker translation approval are not claimed. Porting map/repo skills from prior unmerged work are absent; their known procedures are applied explicitly.

## Final evidence and Tolga handoff

- Eight feature commits plus a final review/documentation commit on `mushaf/M8-passbook-improvements`. No community implementation or migration changes.
- `npm run verify` passes lint, unit/database tests and production build/TypeScript. Final command count is recorded in the Codex log. Existing font fallback/reader tracing build warnings remain.
- Playwright at 390x844 exercised English/Burmese screens, synthetic session saves, failed-save recovery, details/edit/received/delete, empty state, calculator, selected CSV contents and screen-privacy reload persistence. Screenshots are ignored in `.shots/`.
- Codex branch review identified fractional-baht editor minimum (fixed) and browser traversal portability (open). Editor now shares the reload/leave guard.
- Browser Back did not retain the draft in the final traversal experiment. An indexed-history fallback was discarded; Back/Forward protection remains dependent on Navigation API/browser behavior and must be verified/fixed by Tolga before relying on it. Link-leave prompts were exercised; full mobile lifecycle coverage is not claimed.
- User explicitly accepted incomplete runtime proof and requested push for Tolga to verify. Live Supabase writes, live reader accuracy, real-device camera/Back behavior and native-speaker Burmese approval remain unverified. Cloud mutation tests use mocks; RLS tests use an in-memory database.
- Privacy diff review: no new image/model-input paths, no database schema changes, no new real personal data or secrets; export intentionally omits nicknames/IDs. Hide amounts is screen privacy only. Project-owned UI/privacy/board skills and porting map are absent on this branch; their procedures were applied manually, not claimed as tool runs.
