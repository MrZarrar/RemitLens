# RemitLens issue board

The only source of truth for task ownership, dependencies, status and evidence.
Allowed statuses: **Not started**, **In progress**, **Blocked**, **Done**. GitHub issues mirror this board; they do not assign work independently.

## How to use

1. Confirm which developer you work for. Pick only that person's rows and wait for all dependencies to be Done.
2. Set your row In progress before starting. Never start Unassigned or someone else's task; never edit the other person's rows.
3. Read the owning spec and, from T3, `docs/porting-map.md`. Restate the acceptance checks before coding.
4. Set Done only with checkable evidence: commands/results, review findings and the relevant commit. Follow the acceptance checks below and the agent work loop.
5. Add genuinely new work under Unassigned and agree ownership before starting. Report blockers in Evidence; do not silently expand another row.
6. Owned paths are exclusive during a task. T3 documents sequential scaffold-to-M3 and setup-to-M5 handoffs. Core tasks implement adapters/contracts, not Mushaf's screen files.
7. S1/S2 are the explicitly approved bootstrap on main. Later coding tasks use their own task branches. `npm run verify` and project skills first become available in T3; do not claim they ran before then.

## Mushaf: design, screens, copy and pitch

| ID | Task | Depends on | Files owned | Status | Evidence |
|---|---|---|---|---|---|
| S1 | Issue and solution | None | `docs/project-context.md` until handoff to T1 | Done | Approved in chat with “go”; brief under 120 lines, research figures marked (check). No demand or live-data validation claimed. |
| S2 | Repository and board | S1 | `AGENTS.md`, `CLAUDE.md`, `README.md` until T3 setup handoff, `.gitignore`, `.env.example`, `.agents/setup.sh`, `.agents/README.md`, both launch files, `docs/architecture.md`, `docs/issue-board.md` bootstrap, `docs/codex-log.md` bootstrap; initial reference imports | Done | `bash -n .agents/setup.sh`; two live installer runs matched the pinned source, preserved custom skills/agents and resolved Claude links; symlink-parent refusal passed. All 54 retained imports match SHA-256 hashes, including staged bytes; line limits, JSON, ignores, board dependencies and current links checked. `codex review --uncommitted` found no actionable defects. Clean-clone installation passed and left Git clean. Setup commit: `410e0cc`. GitHub task links are recorded in this follow-up commit. No app verify exists yet. |
| M1 | Independent review of refreshed research | T1 | `docs/research-review.md` | Not started | [Issue #1](https://github.com/MrZarrar/RemitLens/issues/1). Acceptance: open original sources for slide-critical claims; review every refreshed brief and its limits; record reviewer, dates, findings and resolutions without rewriting Tolga's files. |
| M2 | Design spec and brand | None | `docs/design.md`, `public/brand/` | Not started | [Issue #2](https://github.com/MrZarrar/RemitLens/issues/2). Acceptance: phone journey, English/draft Burmese copy rules, palette, type, accessible states and sample labels; state acceptance checks and brand assets; distinguish unreviewed Burmese. |
| M3 | Screens on stubs, English and Burmese copy | T3, M2 | `app/` screens/layout/components excluding `app/api/`; `app/globals.css`, `lib/i18n/`; UI tests | Not started | [Issue #3](https://github.com/MrZarrar/RemitLens/issues/3). Acceptance: all core screens and both languages use T3 contracts/stubs; confirmation gates Save; loading/error/empty/sample states; ui-check and verify evidence. Receive the scaffold shell from T3 before editing it. |
| M4 | Pitch deck with real screenshots and Use of Codex slide | T8 | `pitch/` except M5 fallback video | Not started | [Issue #4](https://github.com/MrZarrar/RemitLens/issues/4). Acceptance: capture actual rebuilt screens; cite M1-reviewed figures; describe sample data and limitations; attribute coding, tests, debugging, research and review from the Codex log. |
| M5 | Fallback demo video and final README | T8, X1 | `demo/` ignored local video; `README.md` after T3 setup handoff | Not started | [Issue #5](https://github.com/MrZarrar/RemitLens/issues/5). Acceptance: rehearse photo → confirm → passbook → Broker E unlock; video is playable and ready offline; README commands tested from a clean clone and final limitations stated. Video delivery stays outside Git unless explicitly agreed. |

## Tolga: research and core build

| ID | Task | Depends on | Files owned | Status | Evidence |
|---|---|---|---|---|---|
| T0 | Onboarding | S2 | No implementation files; own board row only | Not started | [Issue #6](https://github.com/MrZarrar/RemitLens/issues/6). Acceptance: clone main; read AGENTS, brief, architecture and board; install the pinned research tools; confirm developer identity, Node 22 and ChatGPT-backed Codex access. No app commands exist yet. |
| T1 | Research refresh with academic-research-skills | T0 | `docs/research/`, `docs/project-context.md` factual updates | Not started | [Issue #7](https://github.com/MrZarrar/RemitLens/issues/7). Acceptance: deep-research fact-check/quick-brief modes and method followed; re-check every (check), dates, denominators, rates, competitor and track claims; log unknowns and author/review status. M1 is the separate independent-review gate. |
| T2 | Build specs: data model, extraction, community | M1 | `docs/data-model.md`, `docs/extraction.md`, `docs/community.md` | Not started | [Issue #8](https://github.com/MrZarrar/RemitLens/issues/8). Acceptance: rewrite from drafts; define validation, fee/benchmark edge cases, temporary-photo cleanup, contracts, RLS, share_rate, protected contributor hash, deduplication, five-account threshold, sample flags and retention; add checkboxes with testable acceptance checks. |
| T3 | Scaffold, contracts, repo skills and porting map | T2, M2 | `package.json`, lockfile, TS/Next/Tailwind/test config, `lib/contracts.ts`, `.agents/skills/{ui-check,receipt-eval,privacy-guard,board}/`, Claude links for those skills, `docs/porting-map.md`, setup section of `README.md`; initial app shell handed to M3 | Not started | [Issue #9](https://github.com/MrZarrar/RemitLens/issues/9). Acceptance: scaffold only after specs; one-command verify; explicit LAN origins; stable screen/core contracts and stubs; exact file ownership/handoffs; usable four project skills; test-first/verify/review/privacy evidence. T3 must supply dependencies needed by the agreed core tasks. |
| T4 | Rate engine | T3 | `lib/ledger/calc.ts`, benchmark modules and their tests | Not started | [Issue #10](https://github.com/MrZarrar/RemitLens/issues/10). Acceptance: pure TypeScript; principal/fee handling, promised/received distinction, dated matching, negative/missing comparisons and per-entry totals pass spec checks and verify. |
| T5 | Upload route and receipt reading, accuracy loop | T3 | `app/api/extract/`, `lib/extraction/`, receipt-evaluation scripts and tests | Not started | [Issue #11](https://github.com/MrZarrar/RemitLens/issues/11). Acceptance: upload boundaries, sharp metadata removal, tool-free codex exec with ChatGPT sign-in, schema/validation/manual fallback, private temp cleanup on every exit; receipt-eval on all synthetic cases with honest failures and regression evidence. |
| T6 | Storage, Confirm saving and passbook on persisted data | T4 | `lib/ledger/store.ts` and storage tests, `lib/supabase/`, ledger/rate migration files, `supabase/seed/rates.sql`, database-setup script | Not started | [Issue #12](https://github.com/MrZarrar/RemitLens/issues/12). Acceptance: implement T3 screen contracts; only confirmed entries save; rows survive app restarts; promises stay distinct; RLS isolation passes for separate accounts; passbook loads saved synthetic transactions. No real worker data. |
| T7 | Community rates and community screen on persisted data | T6 | `lib/community/` and tests, community migration files, `supabase/seed/community.sql` | Not started | [Issue #13](https://github.com/MrZarrar/RemitLens/issues/13). Acceptance: replace the Community contract's stub; opt-in share_rate validates ownership/inputs and derives rate/period; protected hash and duplicate rules; sample A–E seeds; E has four accounts and a new eligible share unlocks its median; RLS/threshold/sample tests and verify pass. |
| T8 | Integration and debug loop | M3, T5, T7 | Integration tests; fixes in Tolga-owned modules; coordinated UI fixes stay with Mushaf | Not started | [Issue #14](https://github.com/MrZarrar/RemitLens/issues/14). Acceptance: full phone flow uses reader and persisted data; manual/refusal/network paths checked; real-phone camera and selection tested; correct sample badges and E unlock; verify, review and privacy findings resolved with evidence. |

“Persisted data” means saved synthetic transactions in this prototype, not real workers or verified transfers. T6/T7 wire the adapters consumed by M3's screens; they do not take ownership of the screen components.

## Shared: Unassigned until agreed

| ID | Task | Depends on | Files owned | Status | Evidence |
|---|---|---|---|---|---|
| X1 | Cross review | T8 | Review report path agreed on assignment; fixes stay with each file's owner | Not started | [Issue #15](https://github.com/MrZarrar/RemitLens/issues/15). Unassigned. Acceptance: independently review rebuilt flow, calculations, access controls, sharing, copy, research claims and demo limitations; route findings to owners and verify resolutions. |
| X2 | Freeze, rehearse and submit | M4, M5, X1 | Submission checklist and release actions agreed on assignment | Not started | [Issue #16](https://github.com/MrZarrar/RemitLens/issues/16). Unassigned. Acceptance: confirm event rules/deadline, rehearse pitch and fallback, freeze exact commit, confirm visibility and submit deck/repository; no push/tag/publication without specific approval. |

## Stretch: no assignment or build commitment

LINE capture; recipient confirmation; exportable record; other corridors; hosted demo URL. Add a scoped Unassigned row only when one is selected. A hosted reader needs a separately agreed runtime/authentication design.
