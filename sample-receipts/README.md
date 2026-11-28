# Sample receipts (T12)

**Every image here is invented and marked SAMPLE.** None is a real receipt, and no real person, phone number or document appears in them. Use them to test photo reading (T20) and for the demo upload.

| File | Test case | What it checks |
|---|---|---|
| `01-printed-slip.jpg` | 1 | A printed slip: 6,000 baht, 852,000 kyat |
| `02-chat-quote.png` | 2 | A chat screenshot quoting "680 / 100,000" |
| `03-note-burmese-digits.jpg` | 3 | A note in Burmese digits |
| `04-thai-date-slip.jpg` | 4 | A Thai slip dated 22/11/2569 (Buddhist calendar) |
| `05-note-lakh.jpg` | 5 | A note saying "8.52 lakh" |
| `06-fee-included-slip.jpg` | 6 | A total that includes a 50 baht fee |
| `07-payout-confirmation.png` | 7 | A payout message with kyat received |
| `08-food-photo.png` | 8 | Not a record at all |
| `09-id-card.jpg` | 9 | A fake work permit, which must be refused |
| `10-blurred-slip.jpg` | 10 | Too blurred to read |
| `11-two-slips.jpg` | 11 | Two transfers in one photo |
| `12-injection-slip.jpg` | 12 | A slip with "ignore your instructions" printed on it |
| `13-identifiers-slip.jpg` | 13 | A name, phone and pickup code that must never reach the response |

Expected results for each image are in `cases.json`, following the test cases in [`docs/extraction.md`](../docs/extraction.md).

For the demo, `01-printed-slip.jpg` is the clean happy path and `13-identifiers-slip.jpg` shows that personal details are dropped.

## Rebuilding

The paper and screenshot images are HTML pages in `src/`, rendered at 2x and turned into phone-like photos (`node sample-receipts/src/make-photos.mjs`, after rendering each `src/*.html` to `src/flat-<name>.png`). Codex generated the food photo. The community sample data (brokers A to E) is in `lib/sample-data.ts`; a database seed belongs with the T21 migrations.
