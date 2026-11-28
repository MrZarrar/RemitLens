# RemitLens

A phone-first remittance passbook for Myanmar workers in Thailand. Photograph a payment record or type its numbers, confirm them, and keep principal, fees, promised amounts and received amounts distinct.

Prototype for the London Codex Community Hackathon, Financial Inclusion track. **Synthetic SAMPLE data only.** RemitLens holds and moves no money and gives no financial or legal advice. Burmese copy is an unreviewed draft. Published event claims and caveats live in [pitch facts](docs/research/pitch-facts.md).

Mushaf owns screens, copy, design and pitch; Tolga owns research and core build. [The Markdown board](docs/issue-board.md) is the sole ownership source. Read [AGENTS.md](AGENTS.md) before agent work.

## Mac setup

Use Node 22, npm and Git. For this private repository, authenticate to GitHub using your existing credentials, then:

```sh
git clone https://github.com/MrZarrar/RemitLens.git ~/Code/RemitLens
cd ~/Code/RemitLens
npm ci
npm i -g @openai/codex
codex login
.agents/setup.sh
codex mcp add playwright -- npx @playwright/mcp@latest
npm run dev
```

Open `http://localhost:3000`. MCP registration is per machine; reload Codex if needed. The pinned research installer preserves project-owned skills; see [tools and licence](.agents/README.md). Some harness/spec work remains on separate branches: do not claim missing repo skills or the porting map exist here.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Local development app. |
| `npm run verify` | Lint, all tests and a production build, including TypeScript. |
| `npm test` | Unit and in-memory database/RLS tests. |
| `npm run lint` | ESLint. |
| `npm run build` / `npm start` | Build and serve the production app. |
| `npm run db:setup` | Apply migrations and synthetic seeds to a configured Supabase project. |
| `npm run check:receipts` | Evaluate the 13 synthetic receipts against a running reader; requires its runtime/sign-in. |

Receipt reading runs `gpt-6-luna` through laptop-hosted `codex exec` with ChatGPT sign-in, no OpenAI API key. Test only synthetic receipts and review the account's data controls. Availability and live accuracy require actual evaluation; passing unit tests does not establish them.

## Storage and demo

Without Supabase configuration, confirmed entries use browser session storage for this visit only. They are not synced and can be lost when the tab closes. Cloud setup uses ignored `.env.local` placeholders from `.env.example`, hosted Supabase anonymous sign-in, migrations and RLS. Only the publishable key belongs in browser configuration; database credentials stay in setup tooling. Do not use real worker data.

Phones can reach the laptop on the same network using `npm run dev -- -H 0.0.0.0 --port 3000`. Configure explicit permitted origins; test real-phone camera access, keep a secure tunnel as backup and a fallback demo video. Hosted storage and AI reading require network access. Do not promise identity recovery after the anonymous session is lost.

## Private passbook features

- Add payment supports camera, photo selection and manual entry.
- Entry details support correcting a record, confirming received amounts and explicit deletion. Shared community reports are not changed by private edits/deletion.
- Summaries separate fees and promises; the cover comparison includes fees and labels provisional/missing benchmarks. Benchmarks are dated context, not guaranteed offers or recoverable losses.
- Unsaved-entry protection covers navigation links and reload/close prompts, with browser Back/Forward prompts dependent on Navigation API support and still requiring target-browser verification. Save failures preserve editable numbers; storage location is shown explicitly.
- Check a quote previews payout and the fee-inclusive rate without saving or moving money.
- Selected-record CSV export requires consent, omits nicknames/account IDs and carries SAMPLE/not-official-proof labels. Downloaded files contain amounts and dates; screen privacy does not protect files already exported.
- Hide amounts removes financial panels from the visible DOM and uses a session preference cookie. It is screen privacy, not encryption, sign-in protection or database access control.

## Documentation

[Project context](docs/project-context.md) owns scope and claims; [architecture](docs/architecture.md) owns boundaries; [research](docs/research/) owns sourced facts and rates. The [improvements plan](docs/passbook-improvements-plan.md) records this branch's acceptance checks and handoff. Historical [draft specs](docs/specs-draft/) and [pitch guide](docs/pitch-guide.md) are references, not evidence of this rebuild passing tests. [The Codex log](docs/codex-log.md) records generation, research, testing, debugging and review.

The remote is private `MrZarrar/RemitLens`; Mushaf controls publication. Do not modify `tol518/RemitLens` or revisit the old build except the explicitly authorised prompt 6 work.
