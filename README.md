# RemitLens

A phone-first remittance passbook for Myanmar workers in Thailand: photograph a record, confirm the numbers, and compare what was sent, promised and received against dated benchmark rates.

**Rebuild setup only.** There is no runnable app, `package.json` or verified product behaviour yet. Tolga scaffolds the app in T3. The included receipt fixtures are synthetic and labelled SAMPLE; the copied pitch guide and draft specs describe the previous build, not this repository's results.

RemitLens holds and moves no money and gives no financial or legal advice. The intended Financial Inclusion benefit is understandable cash-flow records for underserved workers; demand and financial outcomes remain unproven.

## Hackathon and team

Built for the Codex Community Hackathon, London, Financial Inclusion track. The reference brief gives a submission deadline of **17:30 GMT, 28 November 2026 (check)** and makes **Use of Codex worth 20% (check)**. Re-check event rules and eligibility through T1 before relying on them. The deck and repository are submission deliverables; keep a fallback demo video.

| Developer | Responsibility |
|---|---|
| Mushaf | Design, screens, English and draft Burmese copy, pitch deck and demo. |
| Tolga | Research refresh, build specs, scaffolding and the core build. |

[`docs/issue-board.md`](docs/issue-board.md) is the only source of truth for ownership, dependencies, status and evidence. Read [`AGENTS.md`](AGENTS.md) before agent work. Do not start another developer's task or an Unassigned row.

## Mac setup now

Use **Node 22** and npm. Install Node 22 using your existing Node installer/version manager; `node --version` should report `v22.x`. If Git is missing, install Apple's command-line tools with `xcode-select --install`. Authenticate to GitHub for this private repository, then:

```sh
mkdir -p ~/Code
git clone https://github.com/MrZarrar/RemitLens.git ~/Code/RemitLens
cd ~/Code/RemitLens
git switch main
npm i -g @openai/codex
codex login
.agents/setup.sh
```

If cloning with HTTPS requires authentication, use your existing GitHub credentials or `gh auth login` followed by `gh auth setup-git`. Codex uses your ChatGPT sign-in on the demo laptop; there is no OpenAI API key. Use synthetic inputs and check the account's data controls before model calls. `gpt-6-luna` availability and the exact reader invocation are verified in T5, not by installing the CLI.

The setup script installs pinned research skills for Codex and Claude Code. It is safe to run twice and preserves our own skills. See [agent tools, limitations and licence](.agents/README.md). No app dependency installation is needed at this stage.

## App commands follow in T3

T3 adds and documents dependency installation, `npm run dev`, `npm run verify`, database setup, the project skills, contracts and `docs/porting-map.md`. **Do not run or claim these checks now: there is no app to build yet.**

The agreed app uses Next.js App Router, TypeScript, Tailwind and hosted Supabase with anonymous sign-in and row-level security. Copy `.env.example` to an ignored local environment file only after T3 confirms the names. The publishable key may reach the browser; database credentials must remain server/setup-only. Enable anonymous sign-in in the Supabase project. T6 supplies migrations, seed instructions and access-isolation checks.

The laptop runs `codex exec` for receipt reading and hosts the app. Phones use the same Wi-Fi/hotspot and the planned command `npm run dev -- -H 0.0.0.0 --port 3000`, with explicit `allowedDevOrigins` configured in T3. Saved entries live in hosted Supabase and survive app restarts; this is not an offline guarantee. Test camera and photo selection on real phones, use a temporary secure tunnel as backup, and keep the fallback demo video. Launch presets are in `.agents/launch.json` and `.claude/launch.json`.

## Documentation map

| Document or directory | Owns |
|---|---|
| [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md) | Shared agent rules; Claude's pointer to them and the board. |
| [`docs/project-context.md`](docs/project-context.md) | Agreed brief, MVP, stretch, claims, safety and hackathon constraints. |
| [`docs/architecture.md`](docs/architecture.md) | Stack, data flow, boundaries and laptop demo. |
| [`docs/issue-board.md`](docs/issue-board.md) | Task ownership, dependencies, status and acceptance evidence. |
| [`docs/codex-log.md`](docs/codex-log.md) | Dated evidence of Codex coding, tests, debugging, research and review. |
| [`docs/research/`](docs/research/) | Unchanged starting briefs; T1 refreshes them and M1 reviews independently. |
| [`docs/research/pitch-facts.md`](docs/research/pitch-facts.md) | Approved numerical wording, sources and caveats, pending refresh. |
| [`docs/research/method.md`](docs/research/method.md) | Citation, source grading and independent-review requirements. |
| [`docs/specs-draft/`](docs/specs-draft/) | Historical data-model, extraction, community and design specs; not current implementation claims. |
| [`docs/pitch-guide.md`](docs/pitch-guide.md) | Unchanged historical pitch guide; its tests and working features are not this rebuild's results. |
| [`.agents/README.md`](.agents/README.md) | Research tools, project-skill handoff, licence and launch presets. |
| [`sample-receipts/`](sample-receipts/) | Synthetic SAMPLE images, generation sources and `cases.json`, unchanged. |
| [`public/brand/`](public/brand/) | Starting brand assets; M2 owns their revision. |

T2 creates `docs/data-model.md`, `docs/extraction.md` and `docs/community.md`. M2 creates `docs/design.md`. M1 records independent findings in `docs/research-review.md`. T3 creates `docs/porting-map.md`. Their board rows contain acceptance checks; none of these future files should be mistaken for something already delivered.

Copied starting documents retain their original links, dates and old-build status wording. Some links refer to files that later tasks will create. Use the map above to distinguish historical material from the new specifications. All later prompts use this repository; only prompt 6 may revisit the old build.

The remote is **private `MrZarrar/RemitLens`**. Mushaf will make it public before submission. Do not modify `tol518/RemitLens`.

## Private passbook improvements

`npm run verify` runs lint, tests and a production build (including TypeScript). The approved [implementation plan](docs/passbook-improvements-plan.md) tracks receipt updates, edits/deletion, payment breakdowns, draft protection, calculator, selected-record export and screen privacy. Community implementation is outside this change.
