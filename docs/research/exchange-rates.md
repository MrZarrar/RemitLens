# R1 · Four THB-to-MMK rate observations

**Cutoff and retrieval date** — 28 November 2026

**Mode** — Deep-research quick brief

**AI disclosure** — OpenAI Codex searched and read public sources using its web tool and curl, checked the Burmese quote wording and CBM’s API data, and wrote and checked this brief.

Review status: approved for hackathon use; reviewer: Codex for Mushaf; date: 2026-11-28. Independent source checks and Mushaf-reported manual checks are distinguished in [the review record](../research-review.md). Minor notes below are non-blocking.

## Summary

The latest verified observations are about **156.25 kyat per baht** for baht-to-kyat exchange in the Mae Sot border market on **26 November**, **136** for Myanma Tourism Bank worker remittances on **28 November**, and **125.30** and **61.89** for CBM online trading and reference on **27 November**, respectively. [DVB, 26 Nov][dvb] · [MTB English worker board, 28 Nov][mtb] · [CBM trading PDF, 27 Nov][trading] · [CBM reference history, 27 Nov][history]

## Seed observations

| kind | kyat per baht | wording as quoted | effective date | date note | source name | source URL | retrieval date |
|---|---:|---|---|---|---|---|---|
| border | 156.25 | “ဘတ် ၆၄၀ ဆိုရင် ကျပ် ၁ သိန်းလောက်” | 2026-11-26 | Same-day report, published 26 Nov. Approximate THB→MMK exchange in Mae Sot border-market coverage. Exact time, operator and fees unstated. | Democratic Voice of Burma (DVB) | https://burmese.dvb.no/post/519111 | 2026-11-28 |
| bank_worker | 136 | “THB : MMK 136” | 2026-11-28 | English worker board explicitly dated 28 Nov. Separate publication timestamp unstated. Inbound wages, whole-kyat quote. | Myanma Tourism Bank | https://mtb.com.mm/ | 2026-11-28 |
| cbm_online | 125.30 | “(MMK/THB) 125.30” | 2026-11-27 | Trading day and official post date both 27 Nov. One platform rate. Buy/sell side and calculation method unstated. | Central Bank of Myanmar (CBM), FX Market Online Trading Platform Data | https://www.cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%2827-11-2026%29.pdf | 2026-11-28 |
| cbm_reference | 61.89 | “1/-=K” · “61.89” | 2026-11-27 | HTML table as of 27 Nov and matching API observation date. Separate publication timestamp unstated. Indicative reference-side cross-rate per 1 THB, with no transaction side. | Central Bank of Myanmar (CBM), Reference Exchange Rate | https://forex.cbm.gov.mm/api/history/27-11-2026 | 2026-11-28 |

## Evidence and seed limits

- **Border, moderate (established news, original reporting).** DVB cites Mae Sot exchange operators and describes around 100,000 MMK received for 640 THB on 26 Nov. Normalise the quote as `100,000 ÷ 640 = 156.25` MMK/THB. Two decimals preserve the arithmetic on the quoted inputs. The underlying quote remains approximate. DVB’s headline figure of 600 THB per 100,000 MMK is for selling kyat. [DVB, 26 Nov][dvb]
- **Bank worker remittance, strong for published quotes (primary bank data).** The English page places 136 under “Workers' remittance rates for (28-11-2026)”. The adjacent FX board is dated 27 Nov. MTB’s Burmese page was also observed with a worker board explicitly dated 27 Nov at 136, and the live Burmese page subsequently showed 28 Nov at the same value. CB Bank’s 27 Nov worker section separately shows 136, while its online trading board quotes THB buy/sell at 124.92/125.68. The seed is MTB’s published inbound worker quote. [MTB English board, 28 Nov][mtb] · [MTB Burmese board, 27 Nov snapshot and 28 Nov live update][mtb-my] · [CB Bank worker and trading boards, 27 Nov][cb-bank]
- **CBM online trading, strong for the published figure (official data).** CBM’s 27 Nov PDF directly quotes THB and reports 10 THB transactions. The 28 Nov *Global New Light of Myanmar* (state media, supporting evidence for trading activity) prints a 27 Nov range of 125.30–125.70 and the same THB volume. The seed uses CBM’s single published figure. [CBM post, 27 Nov][trading-post] · [CBM PDF, 27 Nov][trading] · [GNLM, 28 Nov, p. 6][gnlm]
- **CBM reference, strong for the published series (official data).** The Thai baht row in the 27 Nov table gives 61.89 on the reference side and 107.87 on the indicative market-trading cross-rate side. The dated reference API returns THB 61.89. Use that reference value for context and the direct THB platform PDF for the online trading seed. [CBM reference table, 27 Nov][reference] · [CBM reference history, 27 Nov][history] · [CBM trading PDF, 27 Nov][trading]

### Devil's advocate check

Dawei Watch (established regional news, moderate for its own quote) gives 630 THB for 100,000 MMK at midday on 26 Nov, or about **158.73 MMK/THB**, rounded to two decimals. Its report includes a southern Thailand operator and a border trader, but does not tie that rate to a specific crossing. DVB’s slightly lower quote has clearer Mae Sot market attribution. The reports leave timing, provider and fees unresolved. A later date-stamped, same-direction quote tied to a crossing would supersede the seed. [Dawei Watch, 26 Nov][dawei] · [DVB, 26 Nov][dvb]

Two reports published on 27 Nov warranted checking for a later observation. IMNA/Mon News (regional news, limited for this seed) reports about 160 kyat per baht **by mid-November** in open-market discussion, without a border venue or transaction side. Mekong News (regional news, moderate for its reported level) gives 595 THB received per 100,000 MMK on the **evening of 26 Nov** in eastern Shan coverage. That is the kyat-to-baht side. [IMNA, 27 Nov][imna] · [Mekong News, 27 Nov][mekong]

## Scope and searches

Searched English, Burmese and Thai for baht/kyat exchange with Mae Sot, Myawaddy, Tachileik and November date terms. Checked original reports, Ministry of Commerce border reports, bank pages, CBM’s November archive and its documented daily endpoints. The CBM archive lists online trading releases for 25–27 Nov. In the official reference API, 25, 26 and 27 Nov returned 61.58, 61.67 and 61.89 for THB, respectively. The 23, 24 and 28 Nov responses contained empty rate arrays. Dates in the seed come from the sources’ own observation labels or dated history. [CBM November archive][archive] · [API documentation, undated][api] · [23 Nov][history23] · [24 Nov][history24] · [25 Nov][history25] · [26 Nov][history26] · [27 Nov][history] · [28 Nov][history28]

### Could not verify

- A newer corridor-specific THB→MMK quote for 27–28 Nov, a date-pinned archive of the worker boards, or any worker’s net payout, fees or partner terms. The bank URLs are live boards. [DVB, 26 Nov][dvb] · [MTB, 28 Nov][mtb] · [CB Bank, 27 Nov][cb-bank]
- Which rate actually applied to a qualifying mandatory transfer. CBM’s 17 Nov PDF establishes 125.30 as that day’s online trading figure (official data, strong). The Institute for Strategic Policy and Nelson Mandela Center’s September 2026 brief attributes the mandatory 25% conversion to the online rate (think tank, limited for actual application). The labour notice dated 28 Aug 2024 and posted 6 Sep specifies channels without setting a rate (official primary text, strong for the rule’s wording). [CBM PDF, 17 Nov][trading17] · [ISP policy brief, Sep 2026, p. 3][isp] · [Labour notice, 6 Sep 2024][labour]

## Use in RemitLens

Import the four rows as historical observations. Display the border value as approximate and restrict comparisons to the matching date and direction. Keep the bank rate provider-specific and the CBM series labelled as context. A fee-adjusted benchmark requires fee evidence. When a matching benchmark is unavailable, display the receipt’s implied rate by itself.

The synthetic `01-printed-slip.jpg` case is dated **22 November 2026**. The seed observations are dated **26–28 November 2026**, so show only the slip’s implied rate. [Synthetic receipt cases](../../sample-receipts/cases.json)

**SAMPLE manual-entry demo, hypothetical and outside the database seed.** For a **26 November 2026** Thailand-to-Myanmar entry with 1,000 THB paid and 150,000 MMK promised, show the implied 150 MMK/THB alongside the same-day approximate Mae Sot border benchmark of 156.25 MMK/THB as market context. [DVB, 26 Nov][dvb]

[dvb]: https://burmese.dvb.no/post/519111
[mtb]: https://mtb.com.mm/
[mtb-my]: https://mtb.com.mm/mm/
[cb-bank]: https://www.cbbank.com.mm/en/online-trading-platform
[trading]: https://www.cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%2827-11-2026%29.pdf
[trading-post]: https://cbm.gov.mm/content/10958
[trading17]: https://cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%2817-11-2026%29.pdf
[gnlm]: https://www.moi.gov.mm/nlm/file-download/download/public/5650#page=6
[reference]: https://forex.cbm.gov.mm/index.php/fxrate
[history]: https://forex.cbm.gov.mm/api/history/27-11-2026
[history23]: https://forex.cbm.gov.mm/api/history/23-11-2026
[history24]: https://forex.cbm.gov.mm/api/history/24-11-2026
[history25]: https://forex.cbm.gov.mm/api/history/25-11-2026
[history26]: https://forex.cbm.gov.mm/api/history/26-11-2026
[history28]: https://forex.cbm.gov.mm/api/history/28-11-2026
[api]: https://forex.cbm.gov.mm/api/
[archive]: https://www.cbm.gov.mm/news-archive/202611
[dawei]: https://www.daweiwatch.com/26/11/2026/141354/
[imna]: https://monnews.org/2026/11/27/record-high-prices-deepen-hardship-amid-budget-deficit-and-money-printing-plans/
[mekong]: https://mekongnewsmm.com/%E1%80%94%E1%80%B1%E1%80%B7%E1%80%85%E1%80%A5%E1%80%BA%E1%80%9E%E1%80%90%E1%80%84%E1%80%BA%E1%80%B8/34866/
[isp]: https://www.ispadvisory.com/wp-content/uploads/2026/09/Myanmar-Formalizing-Worker-Remittances-from-Thailand-1-final.pdf#page=3
[labour]: https://www.moi.gov.mm/moi%3Aeng/news/15325


## Independent review findings — 28 November 2026

Approved at Mushaf’s direction after independent checks and his reported manual review. The author’s text above is preserved apart from the status line; historical references to pending review describe the author handoff.

| Claim | Finding | Source checked | Suggested wording |
|---|---|---|---|
| Four seed observations | Confirmed dated values and arithmetic; observations are different products and dates. | DVB 26 November; MTB 28 November; CBM 27 November trading PDF and reference API | Keep dates, series and direction visible; do not present a guaranteed attainable rate. |
| Border quote direction | 640 THB buys about 100,000 MMK, implying 156.25 MMK/THB; the reverse-side headline is different. | DVB original report | Retain the explicit conversion direction. |
| CBM series and missing dates | Trading and reference series differ. Empty API arrays do not establish market inactivity. | Original CBM PDFs and daily reference responses | Retain separate series and missing-data caveats. |
| Historical and sample observations | Historical sources checked; approximate dates and unspecified sides remain limited. Synthetic examples are not real transfers. | Listed historical border reports, bank pages and sample annotations | Keep historical context separate from current observations and label demo entries SAMPLE. |
