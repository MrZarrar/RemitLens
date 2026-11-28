# RemitLens: agent instructions

RemitLens is a phone-first passbook for Myanmar workers in Thailand who send money home through brokers.
AI reads a synthetic receipt and proposes values; the worker confirms them before code compares dated rates and saves a private ledger entry.
Optional sharing shows broker medians after a contributor threshold; the app holds and moves no money and gives no financial or legal advice.

## Read the owning document

| Task | Owning document |
|---|---|
| Ownership, dependencies, status and evidence | `docs/issue-board.md` |
| Scope, users, claims, privacy and event constraints | `docs/project-context.md` |
| Setup, commands and documentation map | `README.md` |
| Stack, trust boundaries and data flow | `docs/architecture.md` |
| Ledger, benchmarks, fees and totals | `docs/data-model.md` (T2); until then `docs/specs-draft/data-model.md` is reference only |
| Uploads, model output, validation and refusals | `docs/extraction.md` (T2); draft in `docs/specs-draft/` |
| Sharing, contributor hashes, thresholds and retention | `docs/community.md` (T2); draft in `docs/specs-draft/` |
| Screens, copy, Burmese, palette, typography and motion | `docs/design.md` (M2); draft in `docs/specs-draft/` |
| New facts, rates, competitors or pitch figures | Relevant brief in `docs/research/`; `pitch-facts.md` owns safe numerical wording |
| Research method and independent review | `docs/research/method.md` |
| Task interfaces, old-to-new mapping and file handoffs | `docs/porting-map.md` (T3) |
| Tools, licences and skill availability | `.agents/README.md` |
| Pitch background; historical build claims only | `docs/pitch-guide.md` |
| Synthetic receipt cases | `sample-receipts/cases.json` |
| Evidence of Codex coding, tests, debugging, research and review | `docs/codex-log.md` |

## Team and ownership

- Mushaf: design, screens, copy, deck and demo. Tolga: research, specs and the core build.
- `docs/issue-board.md` is the only source of truth for task ownership. If the developer is unclear, ask before starting.
- Work only on that developer's rows. Never start an Unassigned task or someone else's task; ask for assignment first.
- Inspect the branch, status, diff and board before changing anything. Preserve unrelated work.
- Do not edit the other developer's rows or owned files. Request a documented handoff for shared-file changes; no concurrent ownership.
- Read copied drafts as historical reference, not current acceptance criteria. No app code before T3.
- Later prompts use this repository's material; do not reopen the old build except in prompt 6.

## Guardrails

- No real personal data: only clearly labelled synthetic SAMPLE inputs, reports and screenshots. No real receipts, names, phones, IDs, locations or pickup codes in Git, logs or AI uploads.
- No secrets in Git or output. `.env.example` has placeholders only; environment files stay ignored.
- AI suggests; a human confirms every value before saving. Missing or uncertain values require correction, never a silent guess.
- Calculations and validation are code, never model arithmetic. Keep promised money distinct from confirmed receipt.
- No accusations against brokers. Show dated rates and differences, never theft, fraud or guaranteed recoverable savings.
- No overclaiming: no money held or moved, no financial or legal advice, no proven demand, real-data claims, reviewed Burmese or complete anonymity.
- Strip image metadata before processing. Retain no photos; remove any private CLI temporary files on every outcome.
- Sharing is off by default and per entry. Enforce ownership, hash protection and aggregation boundaries on the trusted side.

## Git and definition of done

- One branch per task: `<owner>/<task-id>-<slug>`; use lowercase `mushaf` or `tolga` and the task ID, for example `tolga/T4-rate-engine`.
- Commit on your own branch once `npm run verify` passes. Never push to main, merge, force-push or tag without the developer approving that specific action.
- No AI co-author or attribution lines in commit messages.
- Done means verify passes, the owning spec's acceptance checks are ticked with evidence, the board row and Codex log are updated, and the report states what was verified and what is mocked.
- T3 creates `npm run verify`, the porting map and the project skills below. Before T3, documentation/research tasks use their documented acceptance checks; never claim unavailable commands passed.

## Work loop for every coding task

1. Read the board row, owning spec and task section of `docs/porting-map.md`. Restate the acceptance checks. Mark your row In progress.
2. Write or port the tests first and watch them fail for the expected reason.
3. Implement the smallest change that passes them, respecting the contracts and owned files.
4. Run `npm run verify`. On failure, read the first error, fix its cause and rerun. Stop after 5 failed rounds and report the blocker rather than guessing.
5. UI changes: run the `ui-check` skill. Extraction changes: run `receipt-eval` and its accuracy loop against `sample-receipts/cases.json`.
6. Run `/review` on the branch diff and fix the findings that are real.
7. Run `privacy-guard` on the diff.
8. Use the `board` skill to update your row and `docs/codex-log.md` with evidence, then report.

If a required tool or skill is missing, report that blocker; do not pretend it ran. T3 bootstraps these skills and then uses them for its own completion checks.

## Debugging

Reproduce first, write the failing test, fix the root cause in the shared function rather than each caller, and keep the test as a regression check.

## Research

- Run `.agents/setup.sh` once after cloning. Downloaded tools are ignored; project-owned skills stay tracked.
- Any new fact, figure or rate uses `$deep-research`: fact-check mode for a claim, quick-brief mode for a topic. Follow `docs/research/method.md`.
- No number reaches a slide, the UI or a seed without a source in `docs/research/`. Explicit synthetic inputs must be labelled as assumptions, not observations.
- A brief is Done only after someone other than its author reviews it. T1 writes; M1 independently reviews. Never treat copied review dates as review of refreshed work.
- Do not enable extra paid API calls without explicit agreement. Use available subscription-backed assistants and report unavailable research gates honestly.

## Documentation sync

Update the owning document in the same change: scope/claims → `docs/project-context.md`; ownership/status → `docs/issue-board.md`; setup/commands → `README.md`.
