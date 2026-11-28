# RemitLens: project context

Draft for agreement. Figures marked (check) must be re-checked in T1 and independently reviewed in M1 before use.
The copied pitch guide and specs describe the previous build; their implementation and test claims do not describe this rebuild.

## One-line pitch
A phone-first remittance passbook for Myanmar workers in Thailand: photograph a record, confirm the numbers, and see what was sent, promised, received and paid in fees against dated benchmark rates.

## Problem
- In IOM’s April–May 2024 (check) sample, 93% (check) of Myanmar remitters used informal channels; 60% (check) used hundi or brokers. These are people’s channel choices, not shares of money; the sample is not representative.
- Missing documents can block access to a Thai bank account. Being unbanked does not exclude every formal cash-funded remittance option.
- Costs can sit in explicit fees and the exchange rate. ISP’s September 2026 (check) brief cites hundi fees around 2.5% (check), excluding exchange-rate effects. Never assume that fee for an entry.
- Myanmar requires overseas workers to remit at least 25% (check) of wages through approved channels. The rule dates to September 2023 (check); conversion rates vary by channel.
- ISP reports the mandatory portion uses the central bank’s online rate: about 125 kyat per baht (check) on 17 November 2026 (check), against about 147 (check) at the border. No completed transaction confirms universal application; retain attribution and date limits.
- Scattered or missing records may make transfers hard to reconstruct and brokers hard to compare. Receipt availability, demand for a passbook and financial benefit remain unvalidated hypotheses.
- Sources and permitted wording: [pitch facts](research/pitch-facts.md), [rates](research/exchange-rates.md), [brokers](research/broker-mechanics.md) and [user research](research/user-interviews.md).

## Target user
- A Myanmar migrant worker in Thailand who sends money home through brokers, often in cash, and may lack a Thai bank account.
- Design for phone-only use, limited literacy and limited Thai or English: large numbers, short Burmese and English labels, pictures beside words, large controls and no colour-only meaning.
- Legal status may be precarious. Privacy takes priority over collecting more data or making the demo impressive; never ask for legal status.
- Burmese copy is an unreviewed draft until a qualified speaker reviews it. Do not assume all workers prefer Burmese or have suitable receipts.

## Solution
1. Photograph a receipt, chat confirmation or handwritten record; offer manual entry when there is no usable image.
2. AI proposes visible values and uncertainty. The worker corrects and confirms them before anything enters the passbook.
3. Code calculates the implied rate and separates principal, fees, promised amounts and confirmed receipt.
4. Compare only with compatible, dated benchmarks carrying their source and limitations. Show the implied rate alone when a suitable benchmark is missing.
5. Keep running totals without counting promises as money received; allow opt-in sharing of limited data for community broker medians.

## MVP
- Next.js App Router, TypeScript and Tailwind in one mobile-first repository; English and Burmese across the core screens.
- Capture, Confirm, Passbook and Community; manual fallback and explicit sample labels throughout the demo.
- Receipt reading by gpt-6-luna through `codex exec` using Mushaf’s ChatGPT sign-in on the demo laptop, with no API key. Verify model availability and behaviour during the build.
- Pure TypeScript calculations and validation; the model reads values and never performs financial arithmetic.
- Hosted Supabase Postgres with anonymous sign-in and row-level security. Saved entries survive laptop restarts; anonymous identity recovery is not promised.
- Working opt-in sharing through `share_rate`: verify entry ownership, valid broker and rate, derive shared values on the trusted side, and prevent duplicate contributions under the agreed reporting rules.
- Use a contributor hash to count contributors without exposing account IDs in reports; keep individual reports private and publish medians and counts only.
- A median requires 5 distinct worker accounts. Anonymous accounts cannot prove 5 unique people; disclose that limitation.
- Seed synthetic reports for Brokers A to E, all labelled SAMPLE. Broker E starts at 4 contributors; one new eligible demo contribution makes its median appear.
- The threshold and seed counts are agreed demo parameters, not research findings. T2 specifies reporting windows, hash protection, retention and acceptance checks.

## Stretch
- LINE capture, recipient confirmation, an exportable record, other corridors and a hosted demo URL.
- Hosted receipt reading needs a separately agreed runtime and authentication design; no API-key deployment is in the MVP.

## Claims we may and may not make
- May: a prototype for recording and comparing worker-confirmed transfers; AI proposes, the worker confirms, and code calculates.
- Financial Inclusion fit: cash-flow transparency and financial understanding for underserved workers in Thailand. The track does not explicitly name remittances; mentor acceptance is unconfirmed.
- Sayin already advertises a free Burmese/English manual ledger with offline use; SaverAsia offers comparisons and budgeting. Our proposed distinction is photo-assisted recording plus comparison of confirmed broker outcomes, not proven novelty. T1 refreshes [competitor evidence](research/competitors.md).
- Never claim to hold, move or exchange money; give financial or legal advice; guarantee savings or recovery; establish creditworthiness; or certify regulatory compliance.
- Never call a benchmark the universally attainable “real rate”, a difference theft or broker profit, or a named broker a cheat, scammer or fraud.
- Never present invented receipts, contributors, medians or transactions as real worker data; never reuse the previous build’s results as evidence for this rebuild.
- Never claim reviewed or correct Burmese, proven demand, guaranteed extraction accuracy, complete anonymity or untraceability.

## Privacy and safety
- Synthetic, clearly labelled SAMPLE data only for development, tests and the demo. No real receipts or personal data in Git, logs, screenshots, videos or AI uploads.
- Collect no worker or recipient names, phones, IDs, pickup codes, locations, wages, legal status or compliance information. Broker nicknames stay private; demo community labels are synthetic.
- Strip image metadata with sharp before model processing. Read each photo for extraction and retain no photo in the app, database or logs.
- If the CLI requires an image file, use a private temporary file and delete it on success, failure and timeout. Do not claim RAM-only processing unless verified.
- Model processing is third-party processing. Use synthetic inputs and check the demo account’s data controls; no claim about provider retention without evidence.
- Sharing is off by default and per entry. Explain what is shared and the limits of withdrawal before consent; no photos, amounts or exact transaction dates in public aggregates.
- Contributor hashes and thresholds reduce exposure; they do not guarantee anonymity or stop one person creating multiple accounts. A real deployment needs further safety review.
- Keep secrets out of Git; `.env.example` contains placeholders only. Enforce ledger access with row-level security and test isolation between accounts.

## Hackathon constraints and delivery
- Laptop-hosted demo; phones connect over the same Wi-Fi or hotspot with `next dev -H 0.0.0.0` and configured `allowedDevOrigins`. Verify the camera/upload flow on real phones.
- A temporary tunnel is backup access, not a substitute for a working laptop reader. Keep a fallback demo video for venue network failure; Supabase remains hosted.
- Build with Codex and log coding, tests, debugging, research and review in `docs/codex-log.md`. Use of Codex is 20% (check) of the score.
- Reference deadline: 17:30 GMT (check), Saturday 28 November 2026 (check), for the deck and repository. Re-check event eligibility, build rules and submission requirements before relying on them.
- Reference eligibility requires every team member to be a currently enrolled university student (check). The deck is judged before selected teams pitch; verify the format and timings.
- Mushaf owns design, screens, copy, deck and demo; Tolga owns research, build specs and the core build. `docs/issue-board.md` alone assigns task ownership and dependencies.
- This setup adds documentation, assets and agent tooling only. Tolga scaffolds app code in T3 after its dependencies; copied specs stay drafts until rewritten.
- Remote: private `MrZarrar/RemitLens`; Mushaf makes it public before submission. Do not modify `tol518/RemitLens`.
- The new repository must contain later prompts’ starting material. Do not revisit the old build except in prompt 6; use `docs/porting-map.md` once T3 creates it.
