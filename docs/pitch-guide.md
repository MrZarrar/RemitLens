# RemitLens: the complete guide

Written 27 November 2026 from the repo at commit `5b0f87c`. Every number below comes from `docs/research/pitch-facts.md` or the build docs. Where a claim is unproven, the guide says so, because the judges will ask.

## 1. The one-minute version

RemitLens is a passbook for Myanmar workers in Thailand who send money home through brokers. The worker photographs whatever record they have (a slip, a LINE screenshot, a handwritten note). An AI model reads it and proposes the numbers. The worker checks and confirms them. The app then shows the rate they actually got, how that compares with dated market rates, and keeps running totals of what was sent, what arrived and what was lost to rates and fees. Workers can optionally share their rate anonymously, so everyone can see which brokers currently pay the most kyat per baht.

It does not hold, move or exchange money. It is a record and a comparison.

## 2. The problem

**The people.** IOM's November 2025 estimate implies nearly 3 million registered Myanmar workers in Thailand, inside a wider 4.6 million Myanmar nationals. IOM calls Myanmar to Thailand the largest country-to-country migration corridor in Southeast Asia.

**How they send money.** In IOM's April to May 2024 survey, 93% of Myanmar remitters used informal channels and 60% used hundi or brokers. That is a share of people, not of money, and the sample is explicitly not representative. Many workers lack the documents a Thai bank account needs (19% held a Thai account in one IOM sample). Say "missing documents can block access to a bank account". Never say "almost none have a bank account"; that is unverified and withdrawn.

**How hundi works.** The worker pays an agent in Thailand. A connected agent pays the family in Myanmar. The two agents settle with each other separately, often by offsetting against trade payments, so cash does not cross the border for each transfer. The cost sits in two places: an explicit fee (reported under about 2.5%) and the exchange rate the broker chooses. The rate is the bigger lever, and it is the part the worker cannot see.

**No record.** The research found no standard hundi receipt. What a worker keeps is whatever the broker happens to give: a slip, a chat message, a note. So workers have no reliable record of what they sent, nothing to compare brokers with, and no leverage when a rate looks wrong.

**The 25% rule.** Since September 2023 Myanmar has required overseas workers to send at least 25% of wages through approved channels (banks, licensed remittance businesses, bank-linked services), with receipts. Compliance is linked to passport renewal and overseas employment status. A September 2026 policy brief from ISP reports that this portion is converted at the central bank's online rate, about 125 kyat per baht, against 132 at banks' worker-remittance rate and about 147 at the border. Keep that attributed to ISP: no completed transaction confirms it. On 6 November 2026 Thailand's labour minister opposed the rule, and on 12 November the foreign minister raised exchange-rate losses with Myanmar's leadership.

**Why a rate matters in numbers.** The deck's worked example: 6,000 baht at a benchmark of 135 is worth 810,000 kyat. A broker paying 720,000 kyat (a rate of 120) leaves a difference of 90,000 kyat, 11.11%. This is arithmetic on published rates, not an observed transaction. Say so if asked.

**The four rates.** Be ready to explain why there is no single "real rate".

| Rate | Value | What it is |
|---|---|---|
| CBM reference | about 62 | The central bank's administrative series. Has a free API. Never an attainable payout rate, so the app never uses it as a benchmark. |
| CBM online trading | about 125 | Bank and customer FX trading. Reported as the rate for the mandatory 25%. |
| Bank worker-remittance | 132 (CB Bank, 17 Nov 2026) | A separate product rate for overseas workers. |
| Border or informal | about 147 (report of 5 Nov 2026) | Free-market quotes at the border. Direction, place and timing vary. |

## 3. The solution, step by step

```mermaid
flowchart LR
  P[Phone photo] --> U[Upload route]
  U -->|strip metadata, resize, in memory| R[Codex reads the image]
  R -->|proposed fields| V[Validator]
  V --> C[Confirm screen]
  C -->|worker presses Save| D[(Supabase)]
  T[Dated rate table] --> E[Rate engine]
  D --> E
  E --> B[Passbook]
  D -->|opt-in, 5 workers minimum| M[Community view]
```

**1. Capture.** One big button opens the phone camera. There is also "choose from photos" and "use a sample receipt" for the demo. A line on screen says the photo is not kept.

**2. Extract.** The upload route accepts JPEG, PNG or WebP up to 10 MB, then strips all metadata (location, device) and resizes to 1,600 px with `sharp`, all in memory. It then runs the Codex CLI (`codex exec`) with the model `gpt-6-luna`, signed in with ChatGPT, so there is no API key. Codex is given no tools at all: no shell, browser, web search or plugins, a read-only sandbox, and nothing kept afterwards. The image exists on disk only in a private temp folder for the length of one call.

The model returns structured fields only: status, document type, date with its calendar, baht paid, fee, kyat promised, kyat received, a written rate quote as two numbers, and a high or low confidence for each field. There is no free-text field, so a name, phone number or pickup code has nowhere to go, and text inside the photo cannot be passed through as instructions.

**3. Validate.** Code checks every answer before the worker sees it, and can only lower confidence, never raise it. Examples: Thai Buddhist Era years are converted (2569 minus 543 is 2026, and two-digit years like 66 mean 2566); a fee marked as included is subtracted from the baht paid so the principal and fee stay apart; a kyat-per-baht ratio outside 50 to 250 marks both amounts "check this"; a rate quote that disagrees with the stated kyat by more than 2% marks both as unsure. The model never does arithmetic.

**4. Confirm.** The worker sees each number in a large field. Low-confidence fields get an amber border and the words "Check this". Empty fields stay empty, not guessed. A refusal (not a payment record, an ID card, unreadable, several transfers) never dead-ends: it explains why and switches to typing the numbers. Kyat received is optional, so an entry can be saved as "promised, not yet confirmed". Nothing is saved until the worker presses Save. The press stamps "Confirmed" with the date.

**5. Compare.** A live card shows the rate got (kyat received, or promised, divided by baht paid) and where it sits on a single scale running from the bank worker rate (132) to the border rate (147). The difference from the border rate is shown with a sign and words ("less than the border rate"), not just colour. Every benchmark shows its date and source, and is never called "the real rate".

**6. Passbook.** A green cover with three totals: baht sent, kyat received, and the difference from the benchmark. Below it, ledger lines newest first, each with a dot on the scale. Each entry uses its own dated benchmark.

**7. Community.** After saving, the worker can switch on "Share this rate anonymously" (off by default) and pick a broker from a shared list. Details in section 6.

## 4. How it is built

| Part | Choice |
|---|---|
| App | Next.js 16 (App Router, TypeScript), Tailwind, one repo, mobile first |
| Language | English and Burmese, one toggle on every screen, copy in two JSON files |
| Fonts | Atkinson Hyperlegible Next (made for low vision) and Noto Sans Myanmar |
| Storage | Supabase Postgres with row-level security |
| Identity | Supabase anonymous sign-in: a user id with no email, phone or name |
| Reader | Codex CLI, `gpt-6-luna`, ChatGPT sign-in, no tools |
| Calculations | Pure TypeScript in `lib/ledger/calc.ts`, covered by Vitest |
| Tests | 53 tests, plus database tests on an in-memory Postgres (PGlite), plus `npm run check:receipts` |

**The calculations.** With P as baht paid, F as fee, K as kyat (received if known, otherwise promised) and B as the benchmark:
- Rate got is K divided by P.
- Difference is P times B minus K.
- Total difference, including the fee, is (P plus F) times B minus K.
- Delivery gap is kyat promised minus kyat received, only when both are known.

The benchmark for a date is the latest rate of that kind on or before the date, or failing that the earliest within 7 days after. It is flagged "older benchmark" past 31 days and never interpolated. Entries with no benchmark are counted and left out, not guessed.

**The database.** Two main tables. `entries` has one row per confirmed transfer: date, baht paid, fee, kyat promised, kyat received, the worker's own broker nickname, and how it was entered. It stores no names, phone numbers, recipients, pickup codes, locations, wages, legal status, compliance or photos. `rates` holds the dated benchmarks with their source and URL, readable by anyone and writable only by migrations. Row-level security means one worker cannot read, change or delete another's rows; this was tested on the real Supabase project (15 checks) as well as in memory.

**If the network drops.** An entry is kept in the browser's session storage for that visit and the passbook says so. If Supabase is unreachable the demo does not break.

## 5. The design rules and why

The users may have limited literacy in Thai and English, so every screen leads with one large number and labels are two or three words. Icons sit beside words and are never the only label. Colour is never the only signal. Buttons and inputs are at least 48 px tall. The look is a passbook: deep green cover, white ruled pages, indigo stamp ink for dates and the sample badge, amber only for "check this". Every screen that shows invented data carries a "Sample data" badge. The Burmese copy is a first draft that no native speaker has reviewed. Say that plainly; do not claim it is correct.

## 6. Privacy and the community view

The users are vulnerable. Many are undocumented, hundi is illegal in Myanmar, and the 25% rule gives remittance data political weight. So the design assumes the database could leak.

- Photos are never stored. Only the values the worker confirms are saved.
- Sharing is opt-in per entry. A report holds the broker label, the rate (one decimal) and the week. No amounts, no exact date, no fee, no user id.
- A broker appears only when at least 5 different workers have reported it in the last 30 days. Five transfers from one worker count as one.
- Each worker counts once per broker per week. A newer report replaces the older one.
- The view shows the median and counts only. No individual reports, minimum, maximum or spread, because extremes can point to a person.
- It shows numbers, never accusations. No "cheat", "scam" or "worst". Brokers are sorted by median rate, and one below the threshold says "Not enough reports yet".
- The database works out the rate and week itself from the worker's own saved entry and refuses rates outside 50 to 250, so the browser cannot submit made-up numbers.
- A contributor hash (SHA-256 of worker id, broker key and a secret held in a private schema the API cannot reach) lets the database count different workers without storing who they are.
- Demo broker labels are A to E, all marked sample. In real use a partner migrant-worker organisation would own the broker list and decide whether real names are ever shown.

**The demo trick.** Broker E is seeded with 4 workers, so it shows "Not enough reports yet". Save the sample receipt with sharing on and Broker E chosen, and a fifth worker unlocks E's median on screen.

**What you may say:** "Rates are shared only if the worker chooses, and a broker appears only after five different workers report it. We store no names, phone numbers, photos, wages or locations." **What you may not say:** "fully anonymous" or "untraceable".

## 7. How Codex was used

Use of Codex is 20% of the score, and it appears in two ways.

As the builder: Codex scaffolded the app, built the screen plumbing and first tests, wrote the research briefs (reviewed against sources), generated the logo concepts and the food-photo test image, wrote the extraction schema, prompt and validator with 23 tests, and built the Supabase storage and the community functions. `docs/codex-log.md` has a dated line for each. Claude Code reviewed several of these and did the visual pass; be honest about that if asked.

As part of the product: the running app calls Codex to read receipts, with every tool switched off.

## 8. Where it stands tonight

Working: capture and upload with metadata stripping, photo reading, the confirm screen with confidence marks and refusals, saving to Supabase, the passbook with per-entry benchmarks, opt-in sharing, the community view with the five-worker rule, English and Burmese.

Results: 12 of the 13 synthetic sample receipts read as expected. The miss is the handwritten note in Burmese digits. The model misreads the digits but marks every field "check this", so the worker still catches it. A larger model misread it too and marked its wrong values as sure, so it is not a better choice.

Not done or not proven:
- Real-phone testing of the camera flow (Tolga was testing on 26 November; confirm the outcome).
- Burmese copy review (dropped on 23 November).
- Deleting community reports after 90 days (needs a scheduled job).
- Recipient confirmation, the LINE bot, an exportable complaint record and other corridors are stretch items, not built.
- The demo laptop needs the Codex CLI installed and signed in, with "improve the model for everyone" switched off on that account.

## 9. Questions to expect, and honest answers

**Why would workers use this?** We have no direct demand evidence yet; the team has no worker contacts and the interview prep sits unused. In IOM's survey 59% of remitters reported no sending problems, so do not claim demand. The argument is cash-flow transparency: a worker who can see what each transfer cost can compare brokers and push back on a bad rate. Frame it as a testable hypothesis.

**Isn't there already an app?** Sayin offers a free Burmese and English ledger with manual entry and offline use. SaverAsia compares transfer prices. The World Bank tracks corridor costs. RemitLens differs on two things: photo capture of whatever record the worker has, and comparison of confirmed outcomes across brokers. Say that this is a proposed advantage, not proven novelty.

**What is the real rate?** There isn't one. There are four, with different meanings. The app shows a dated benchmark with its source and says which kind it is. The default is the border rate, with the bank worker rate as context.

**Does this accuse brokers?** No. It shows medians and counts, never wording like cheat or scam, and never names a broker in the demo.

**How do you stop fake reports?** We cannot check that a receipt is genuine, by design. The limits are the five-worker minimum, one voice per worker per week, a median that ignores extremes, and refusing rates outside 50 to 250. Be honest about the gap: anonymous sign-in means one person could open five accounts and unlock a broker alone. A real deployment would need a CAPTCHA on sign-in or accounts vouched for by a partner organisation.

**What about privacy with OpenAI?** Sending a photo to a model is third-party processing. The demo uses synthetic receipts only, and the app strips metadata first. A real deployment would use an API key with a no-retention agreement.

**Does it build credit history?** Do not claim that. A self-recorded passbook is not a credit credential. The track fit is cash-flow and debt management: ILO found Myanmar borrowers paying moneylenders a mean of 16% and a median of 20% a month.

**Why support informal transfers at all?** We help people who are already outside formal services keep a record. We do not endorse the channel, and we do not hold or move money.

**Is the 125 rate real?** It is a published online trading rate (125.30 on 5 November 2026). ISP reports it as the rate for the mandatory 25%, but no completed transaction confirms that for every channel. Keep it attributed.

**Does it work offline or on a weak connection?** Photo reading needs the laptop running the app, with Codex signed in. If Supabase cannot be reached an entry is kept for that visit and the passbook says so.

## 10. Numbers to have in your head

| Fact | Wording |
|---|---|
| Workers | Nearly 3 million registered Myanmar workers implied by IOM's November 2025 estimate, within 4.6 million nationals |
| Informal use | 93% of remitters used informal channels, 60% hundi or brokers (IOM, April to May 2024, a share of people) |
| 25% rule | At least 25% of wages through approved channels since September 2023 |
| Rates | About 62 reference, about 125 online, 132 bank worker rate (17 Nov), about 147 border (5 Nov) |
| Fees | Hundi fees reported under about 2.5%, excluding exchange-rate effects |
| Thai pushback | 6 November 2026, labour minister opposed the 25% requirement |
| Debt | Moneylender loans: mean 16%, median 20% a month (ILO, 2018 fieldwork) |
| Build | 53 tests, 12 of 13 sample receipts read as expected, photos never stored |
| Judging | Five criteria at 20% each: impact, innovation, use of Codex, technical implementation, pitch and communication |

## 11. Pitch logistics

The deck is judged first, at 17:45 on Saturday, and the top 5 teams per track pitch. A pitch is 3 minutes plus 2 minutes of questions, between 18:15 and 19:30. The deck was built for 5 plus 3 minutes, so it needs cutting. Slide 7 (prototype status) and slide 8 (Codex) still need updating for what now works. The fallback demo video (T26) protects you if the live demo or venue wifi fails.

A suggested 3-minute shape: 20 seconds on the worker and the missing record, 30 on the rate and the 25% rule with the 90,000 kyat example, 60 on the live demo (photo, confirm, passbook, then unlock Broker E), 30 on privacy and the five-worker rule, 20 on Codex, and a close on the one-line pitch.
