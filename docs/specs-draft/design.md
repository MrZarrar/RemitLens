# Screen design (T08)

**Owner:** Mushaf · **Status:** built, 23 November 2026 · Built as real screens with sample data, so the build tasks (T19 to T22) wire logic into existing UI instead of starting from a sketch.

## The journey

```mermaid
flowchart LR
  H[Home] --> C[Capture: photo of receipt]
  C -->|photo read by AI| F[Confirm: check each number]
  F -->|worker saves| P[Passbook: totals and entries]
  P --> M[Community: broker rates]
  H --> P
  H --> M
```

A bottom bar with three tabs (Capture, Passbook, Community) is on every screen. Confirm is reached only from Capture.

## Rules for low-literacy users

- **Numbers carry the meaning.** Every screen leads with one large number. Labels are two or three words.
- **Burmese and English everywhere.** One toggle, top right, on every screen, remembered in a cookie. English is the default for the demo; a worker would pick Burmese once.
- **Pictures beside words.** Each tab and each key field has a simple line icon. Icons are never the only label.
- **Colour is never the only signal.** A field to check has amber and the words "Check this". Differences show a sign and words ("less than border rate"), not red and green alone.
- **Big targets.** Buttons and inputs are at least 48 px tall, full width on phones.
- **No accusations.** Brokers appear under the worker's own nickname or as "Broker A, B, C" in the community view. We show rates and counts, never words like cheat or scam.
- **Say what is sample.** Every screen that shows invented data has a "Sample data" badge.

## Look

The app looks like a passbook: a deep green cover (`#17473b`) for totals, white ruled pages for entries, and indigo stamp ink (`#3b3796`) for dates, the sample badge and the confirm stamp. Amber (`#8a5a07` on `#fff5dc`) is kept for "Check this" and "less than the border rate". Type is Atkinson Hyperlegible Next, made for readers with low vision, with Noto Sans Myanmar for Burmese. Tokens live at the top of `app/globals.css`. T17 kept this palette (23 November), after comparing it with monsoon blue, lacquer red and teak.

**Logo (T17):** a receipt with a torn edge under a magnifying glass, drawn as simple strokes so it reads at icon size. Files are in `public/brand/`: `remitlens-mark.svg` and `.png` (green on light), `remitlens-mark-white.svg` and `.png` (for the green cover or dark slides), and `remitlens-app-icon.png` (white on a green rounded square). The browser tab icon is `app/icon.svg`. Set the name "RemitLens" beside the mark in Atkinson Hyperlegible Next, bold, in cover green.

One scale runs from the bank worker rate (132) to the border rate (147). It shows where a rate sits without reading a percentage: your rate on Confirm, your average on the passbook cover, a dot on each passbook line, and brokers A to D on Community.

The only animation is the stamp. Pressing Save stamps "Confirmed" with the date, and the new line is stamped again as it arrives at the top of the passbook. The marker on the scale also glides when a number changes. Both are switched off when the phone asks for reduced motion.

## Screens

### Home
Name, one line on what the app does, the three tabs, and "Prototype. Sample data only."

### Capture (logic: T19)
- One large button: "Take a photo of the receipt" (opens the phone camera through `<input type="file" accept="image/*" capture="environment">`).
- A smaller button: "Choose from photos".
- A text link: "Use a sample receipt", for the demo.
- A reassurance line: "Your photo is not kept. Only the numbers you confirm are saved."
- Until T19 and T20 exist, any choice goes to Confirm with sample values.

### Confirm (logic: T20)
- Heading "Check the numbers". Under it: "The app read these from your photo. Fix anything wrong."
- Fields, each with a large numeric input: Baht paid, Fee (baht), Kyat promised, Kyat received at home, Date, Broker nickname (the worker's own word, optional).
- A field the AI read with low confidence has an amber border and "Check this".
- A live result card under the fields: "Rate you got" (kyat per baht, received divided by baht paid), its place on the rate scale, and the difference in kyat and percent from the border rate, with words saying which way it goes.
- When Supabase is set up, a "Share this rate anonymously" switch, off by default. Turning it on asks which broker from the shared list, with a note on what is shared (T22).
- Primary button "Save to passbook". Secondary "Start again".
- Nothing is saved until the button is pressed (AI suggests, a human confirms). The confirmed entry is saved to the worker's private rows in Supabase (T21). If Supabase can't be reached, it is kept in the browser's session storage for that visit and the passbook says so.

### Passbook (logic: T21)
- A green cover with three totals (baht sent, kyat received, difference from the border rate) and your average rate on the scale.
- Ledger lines, newest first. Each line: date in stamp ink, broker nickname, baht to kyat, the difference, and the rate got with its dot on a small scale.
- A line naming the benchmark and its date and source.

### Community (logic: T22)
- Heading "Broker rates near you" with a "Sample data" badge.
- The report period, then brokers A to D placed on the rate scale by median rate.
- Ledger lines below, highest median first: letter, name, number of reports, median rate. A broker reported by fewer than 5 different workers has a dashed letter and "Not enough reports yet" instead of a rate, and is left off the scale.
- Footer: "Rates from anonymous reports. Your name and photos are never shared."

## Rates and calculations on screen

Formulas follow [`research/exchange-rates.md`](research/exchange-rates.md) ("What this means for the calculations"). The formal spec is T09.

- Rate got = kyat received ÷ baht paid (fee paid separately is not added).
- Difference = baht paid × benchmark − kyat received. Positive means less than the benchmark. A negative difference is kept and shown as "more than the border rate".
- Benchmark shown: the **border rate, about 147.06 kyat per baht** (report dated 5 November 2026). The bank worker-remittance rate, **132** (CB Bank, 17 November 2026), is shown as context. Both are labelled with date and source; neither is called "the real rate".

## Sample data

All invented and labelled. Five passbook entries across November 2026 with three broker nicknames, rates between 138 and 146 kyat per baht, one with a 50 baht fee. Community: four brokers (A to D) with 6 to 21 reports each, plus one (E) with 3 reports to show the minimum-report rule.

## Copy

The copy lives in [`lib/i18n/en.json`](../lib/i18n/en.json) and [`lib/i18n/my.json`](../lib/i18n/my.json), one key per string. **The Burmese is a first draft that no native speaker has reviewed.** The team decided not to get a review (23 November), so the pitch and demo must call it a draft and not claim it is correct.

## Not in this version

Numbers use Latin digits in both languages. No onboarding, no accounts screen (Supabase anonymous sign-in has no visible step), no recipient confirmation (stretch S2).
