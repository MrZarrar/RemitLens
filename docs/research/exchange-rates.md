# Research brief: Where the “real rate” comes from (T02)

**Date:** 17 November 2026
**Mode:** Quick research brief; extended for the benchmark table and T09.
**AI Disclosure:** This brief was produced with AI-assisted research tools: OpenAI Codex (GPT-6 Astra), directed and reviewed by Claude. All findings are verified against cited sources. Verification here means checking what a source reports, not independently auditing transactions; the two lead-supplied observations are identified below. **Review status:** Reviewed by Claude on 17 November 2026. Spot-checked against the originals and confirmed: CB Bank's page for 17 Nov 2026 shows Worker Remittance THB **132** (USD 3,998 + 30) and Online Trading Platform THB 124.92 buy / 125.68 sell [S2]; ISP p. 3 states that the mandated conversion for the 25% requirement uses the online exchange rate rather than the Worker Remittance Rate, and pp. 5–6 give the August 2026 figures cited below [S4]; the CBM reference API values (lead's own observation) [S5]. Not individually re-checked: the CBM PDFs and the historical border quotes.

## Executive summary

Use separate labels for the CBM reference, online trading, worker-remittance and informal market rates. CB Bank publishes **132 MMK/THB for worker remittances on 17 November 2026**; CBM’s reference table shows **62.13**. Neither is a universal payout rate. [S1][s1] [S2][s2]

The mandatory 25% conversion question is only partly resolved. The labour notice specifies channels, not a rate. ISP’s September 2026 brief says the mandatory portion uses the online rate, while separately describing better worker-remittance rates. No primary document retrieved here establishes that distinction for every channel. **Withdraw the old 58% loss illustration.** [S3][s3] [S4][s4]

For the demo, use a manually reviewed, dated benchmark with its market, direction and limitations visible. The reports below establish historical quotes, not a continuous daily series or a rate every worker could obtain. [S9][s9] [S10][s10] [S11][s11] [S12][s12] [S13][s13] [S14][s14] [S15][s15]

## Background and research question

**Question:** For a THB→MMK remittance on a given date, which reference rates exist, what do they represent, and how can RemitLens obtain them?

**Scope:** Desk research through 17 November 2026; rate evidence from 2023–2026. No worker interviews, transfers, app logins or application code. English, Thai and Burmese searches covered CBM tables, bank announcements, the 25% rule, border quotes and market feeds. Exact titles and numbers were checked against retrieved pages; inaccessible originals are identified. This is a targeted search, not a systematic review.

## Key findings

### 1. Four rate categories, with different purposes

| Category | Dated evidence | Meaning and app access |
|---|---|---|
| **CBM reference** | Lead observed `THB: "62.13"`, `USD: "2100.00"` at `/api/latest` on **17 Nov 2026**; historical THB **62.24** for **3 Nov 2026**. CBM’s dated HTML table independently shows 62.13 and 2,100 on 17 Nov. [S1][s1] [S5][s5] | Administrative/reference series. API and published table; retain for labelled context, not as a worker’s attainable benchmark. |
| **CBM market trading / online platform** | **5 Nov 2026:** USD **3,660**, THB **125.30** in CBM’s platform PDF. **21 May 2026:** USD **3,658**, THB **125.30**. [S6][s6] [S7][s7] | Bank/customer foreign-exchange trading, including import/export transactions. CBM publishes dated PDFs; banks publish buy/sell boards. [S2][s2] [S8][s8] |
| **Worker-remittance rate** | CB Bank: **132 MMK/THB**, **3,998 MMK/USD**, with an additional 30 MMK displayed alongside the USD rate, **17 Nov 2026**. KBZ: **3,985 MMK/USD**, effective **20 Mar 2026**. [S2][s2] [S8][s8] | A separate product rate for overseas workers. Obtain the provider’s dated board or actual sender quote; do not assume a USD rate determines the THB payout. |
| **Informal/free/border market** | Around **680 THB per 100,000 MMK**, or **147.06 MMK/THB**, during the week described in a **5 Nov 2026** report. [S14][s14] | Quotes outside the CBM reference/platform series. Reports and market-price services provide observations; transaction direction, place, timing and access remain important. [S14][s14] [S15][s15] [S16][s16] |

**Do not merge 108.28 and 125.30.** CBM’s **17 Nov 2026** reference webpage lists **108.28 MMK/THB** under its indicative cross-rates and market-trading column. Its **5 Nov** platform PDF lists **125.30** as the direct THB market-trading rate. These are different tables and dates; the former is an indicative cross-rate, not evidence of a worker’s baht payout. [S1][s1] [S6][s6]

**What the reference rate is still for:** AMRO’s July 2024 note describes its use for government transactions, international trade and foreign-exchange reserves. This is historical institutional context, not proof that all those transactions still use it in 2026. CBM’s 2019 instruction also identifies revaluation/statistical uses. Customs subsequently moved to online trading rates from January 2025, according to the January 2025 state-media notice. The reference rate still exists as a separately published series in November 2026. [S17][s17] [S18][s18] [S19][s19] [S1][s1]

**Evidence strength:** Strong for what the official and bank tables publish; limited for the rate available to a particular worker. [S1][s1] [S2][s2] [S6][s6] [S8][s8]

### 2. The mandatory 25% portion: online rate is reported, universal application unproven

The Ministry of Labour’s **Notification 108/2024, dated 28 Aug 2024 and published 6 Sep**, requires at least 25% of wages through banks, authorised remittance businesses or international services linked to banks. It requires receipts. Its published text supplies **no conversion rate**. This is a requirement to remit wages, not a statement that 25% of each transfer is confiscated. [S3][s3]

The strongest specific evidence is mixed:

- **ISP, Sep 2026, p. 3:** explicitly says the mandatory portion uses the online rate rather than the better Worker Remittance Rate. But p. 19 discusses a lower mandatory rate conditionally. No cited primary rate order or completed mandatory transfer was identified for the p. 3 assertion. Treat it as a reported policy distinction, not verified universal practice. [S4][s4]
- **ISP, pp. 5–6; lead verified on 17 Nov, also re-read here:** August 2026 CB/KBZ worker rate about **3,965 MMK/USD**, implying about **120 MMK/THB at roughly 33 THB/USD**. This is a derived cross-rate, not a verified Thai-app quote. TrueMoney’s **30 Aug 2026** quote was **786 THB = 100,000 MMK**, about **127.2 MMK/THB**. The general commercial rate was about **3,658 MMK/USD**, or **111 MMK/THB** on that cross-rate assumption. The brief estimates a remaining gap of at least 5–6% against the best informal quotes and identifies documentation as the main access barrier. [S4][s4]
- **Bank evidence:** KBZ’s March 2026 announcement explicitly separates worker remittances from online trade rates. CB Bank’s November board directly publishes a THB worker rate. Neither page says whether a transfer submitted as proof of the 25% requirement receives a different rate. [S8][s8] [S2][s2]
- **Earlier corroboration:** Lincoln Legal’s **8 Aug 2024** newsletter describes its understanding of a salary-remittance rate around **3,387 MMK/USD**, reflecting online trading. It is qualified commentary, predates the requested period and cannot settle 2026 practice. [S20][s20]

**Verdict on “about 125”:** Confirmed as a published **online trading** THB rate, including 125.30 on 5 November 2026. Not confirmed as a universal mandatory-worker conversion rate. The public THB worker quote of 132 is stronger evidence for that bank product than a USD-derived estimate, but does not settle compulsory-channel treatment. No evidence retrieved establishes 62.13 as the standard 2026 worker-remittance payout. [S6][s6] [S2][s2] [S3][s3] [S4][s4]

### 3. Historical free/border THB→MMK observations

Normalisation below is arithmetic: **MMK/THB = 100,000 ÷ quoted THB per 100,000 MMK**. Approximate inputs stay approximate. Publication dates are separate from measurement dates; a reciprocal alone does not prove that the opposite-direction transaction was available at that price.

| Observation date or period | Original reported quote | Normalised MMK per THB | Source, publication date and use restriction |
|---|---|---:|---|
| Around **21 Jul 2023**; exact measurement day unstated | About 1,115 THB / 100,000 MMK | ≈89.69 | KIC via BNI, **21 Jul 2023**; Myawaddy current quote. Period context only. [S9][s9] |
| **23 Jul 2023**, about 4 p.m.; date inferred from “yesterday” in 24 July article | 1,000 THB / 100,000 MMK | 100.00 | DMG, **24 Jul 2023**; Mae Sot quote at suspension of exchanges. Not evidence of continued availability. [S10][s10] |
| **20 May 2024** | 900–910 THB / 100,000 MMK | ≈109.89–111.11 | Eleven, **21 May 2024**; Myawaddy border currency market. Side/fees unstated. [S11][s11] |
| **21 Jul 2024** | 750 THB / 100,000 MMK | ≈133.33 | Eleven, **22 Jul 2024**; Myawaddy. Side/fees unstated. [S12][s12] |
| **10 Sep 2024** | 157.48 MMK / THB, explicitly market rate | 157.48 | Thai DITP Yangon office, **2024 report**, §1.7; table cites MMP and CBM, dated 10 Sep. Online rate separately 106.50; reference separately 62.139. Publication day unstated. [S13][s13] |
| Around **21 Mar 2025**; exact quote day unstated | 130 MMK / THB | 130.00 | DVB, **21 Mar 2025**; explicitly black-market quote in Karen border-trade report. Period context only. [S21][s21] |
| **Recent weeks before 5 Nov 2026** | More than 700 THB / 100,000 MMK | Less than 142.86 | Irrawaddy, **5 Nov 2026**, accessible republication. Bound only; exclude from exact-date calculations. [S14][s14] |
| **“This week” in 5 Nov 2026 report** | Around 680 THB / 100,000 MMK | ≈147.06 | Same report; border market. Do not assign an exact 5 November observation date. [S14][s14] |
| Early-November context; **THB quote day unstated** | About 670 THB / 100,000 MMK; separately about 730 in Thailand–Myanmar market | ≈149.25; ≈136.99 | SHAN, **10 Nov 2026**. Its USD paragraph is dated 4 Nov; the THB figures are not explicitly dated. Direction/location distinction unclear: retain both as context, not an automatic benchmark. [S15][s15] |

**Disagreement:** SHAN’s 670/730 and Irrawaddy’s 680 must not be averaged. They may describe different sides, locations or times; the sources do not resolve this. Prefer an exact dated, same-direction quote for calculations. The Thai official report gives a clearly separated market column, but still relies on another provider for market evidence. News quotes are useful historical observations, not audited transactions. [S13][s13] [S14][s14] [S15][s15]

The **TrueMoney 127.2 quote belongs to formal remittances**, not this free-market table. Nor do CBM’s 125.30 platform rate or its 108.28 indicative cross-rate belong here. [S4][s4] [S6][s6] [S1][s1]

### 4. APIs, public pages and manual collection

| Source | Verified access/evidence | Recommendation |
|---|---|---|
| **CBM reference API** | [API documentation][s5] lists latest, currencies and `history/DD-MM-YYYY`. Lead’s 17 Nov observation: string-valued rates, Unix `timestamp`; [latest][api-latest] and [3 Nov history][api-history] returned the values above. Documentation undated. | Cache the dated response. Preserve quote units: THB/USD observations are per one unit; CBM’s wider table includes currencies quoted per 100. CORS, uptime, historical completeness and usage guarantees were not tested. [S1][s1] [S5][s5] |
| **CBM platform PDFs / bank boards** | CBM has dated platform tables; CB and KBZ distinguish worker rates from other categories. [S6][s6] [S7][s7] [S8][s8] [S2][s2] | Manually transcribe for the demo; later assess permitted automated collection. No documented platform/worker-rate API verified. |
| **Myanmar Market Price (MMP)** | Its terms, updated **27 Oct 2026**, say most prices are collected from market sources and entered by staff; prices are indicative. Website directs users to the app and has policies/support, not a public quote table. [S16][s16] | Plausible manual research source; do not call it audited or an API. Verify the dated THB quote, buy/sell meaning and reuse permission before adopting it. |
| **SetLive** | Indexed API documentation advertises authenticated currency-price and history endpoints, with `buy`, `sell`, timestamps and a generic `source: feed`. Direct fetch returned 403. [S27][s27] | An API lead exists, so “no market API exists” is too strong. THB coverage, upstream provenance and accuracy were not verified; not approved as the benchmark. |
| **EGCurrency / iMyanmarLink** | EGCurrency’s MMK page returned no readable rates. iMyanmarLink labels its unofficial panel as sourced from EGCurrency, but retrieved fields were loading placeholders. [S28][s28] | Not a verified market feed. No reputable gold-shop/money-changer public THB history was established in this search. |

### 5. Quotation formats and converter-site correction

Reports use **THB per 100,000 MMK**, while bank boards also use **MMK per THB**. A **lakh is 100,000**; KBZ’s deposit terms explicitly equate those units. Preserve the original text, currency, base quantity and direction before normalising. A bare “680” is insufficient without human confirmation. These parsing recommendations follow the different formats in the sources. [S10][s10] [S12][s12] [S2][s2] [S22][s22]

| Converter | Retrieved display | Date status and limitation |
|---|---:|---|
| Wise | 62.09 MMK/THB | Dynamic page, publication date unstated; retrieved **17 Nov 2026**. Calls it mid-market. [S23][s23] |
| XE | 62.112 MMK/THB | Retrieved **17 Nov 2026**, display 09:06 UTC; publication date unstated. Distinguishes converter from send quote. [S24][s24] |
| Ria | 61.96290827 MMK/THB | Explicit update **17 Nov 2026, 00:00 UTC**. Says reference only; actual send rates require login. [S25][s25] |
| Coinbase | About 62 MMK/THB | Dynamic page, publication date unstated; retrieved **17 Nov 2026**. Search cache earlier showed 62.16; not a single fixed daily rate. [S26][s26] |
| fx-rate.net | 62.092 MMK/THB | Display **17 Nov 2026, 09:25 CST**, preserving the site’s timezone label. [S29][s29] |

**Correction:** These displays are near the CBM reference level and far below the reported worker/border quotes. That supports excluding them as informal-market benchmarks. It does **not** establish that every site copies CBM directly, or that Ria/XE transfer customers receive the converter rate. Data lineage was not verified. [S1][s1] [S2][s2] [S14][s14] [S23][s23] [S24][s24] [S25][s25] [S26][s26] [S29][s29]

## What this means for the calculations (T09)

**Proposed calculation design, not a claim about industry practice:** use the distinction between provider quotes and reference series above. Label the result **“difference from selected benchmark”**, not money stolen or broker profit. [S2][s2] [S3][s3] [S4][s4] [S14][s14] [S15][s15] [S16][s16]

- Store principal `P` in THB, separately paid fee `F` in THB, net delivered `D` in MMK, promised versus received status, and date. Store benchmark `B` in MMK/THB with source, effective time/period, retrieval date, market, direction, fees and confidence.
- Implied delivered rate: `D / P`. All-in rate where `F` is additional: `D / (P + F)`.
- Principal-only difference: `P × B − D` MMK. All-in comparison against a fee-free benchmark: `(P + F) × B − D` MMK, or `(P + F) − D / B` THB. State that benchmark assumption.
- If `P` already includes the fee, do not add it again. If `D` is net of deductions, do not add those deductions again. Do not assume a universal 2.5% fee.
- Keep negative differences: they mean the observed payout exceeds this benchmark. Missing or mismatched benchmark → show the receipt’s implied rate, without a loss percentage. Never fill missing dates silently or mix USD cross-rates with direct THB quotes.

**Replacement illustration — synthetic sensitivity example, not an observed August transaction or mandatory-portion result.** Assume 6,000 THB principal, no fees, and a hypothetical **135 MMK/THB** informal benchmark. The 135 value is an explicit demo assumption, not a sourced market observation. Use the August worker-rate levels reported by ISP only as scenario inputs. [S4][s4]

| Scenario | MMK received | Difference from hypothetical 810,000 MMK benchmark |
|---|---:|---:|
| Worker rate ≈120 MMK/THB | 720,000 | 90,000; 11.11% |
| TrueMoney quote `100,000 / 786` MMK/THB | ≈763,359 | ≈46,641; 5.76% |

These results are arithmetic on declared assumptions. They do not establish a general 5.76–11.11% cost or prove that a mandatory transfer qualifies for either rate. For a historical demo, replace the assumed benchmark with a compatible dated observation and retain the actual fee conditions. [S3][s3] [S4][s4]

A proposed future community median is a **sample benchmark**, not automatically the market rate. Compare similar dates, directions and payout methods, and disclose sample coverage; the differences across the published observations show why one pooled number is unsafe. [S13][s13] [S14][s14] [S15][s15] [S16][s16]

## Open questions

1. Does a 2026 mandatory transfer receive the online rate, the worker rate, or a provider-specific rate? Obtain a dated bank/embassy instruction or a consented, fully anonymised transaction breakdown that identifies compliance treatment. [S3][s3] [S4][s4]
2. What does the Thai sender actually see after fees, and what can the recipient withdraw? ISP explicitly did not verify the Thai-side app quote. [S4][s4]
3. Can MMP or another named provider supply licensed, timestamped THB history with a clear market and quote direction? [S16][s16] [S27][s27]
4. What do SHAN’s two THB quotes represent? Until resolved, exclude them from automatic comparison. [S15][s15]

## Limitations and source assessment

The source register grades **fitness for this claim**, not political neutrality. Official sources are strongest for their own notices and published rates; bank boards are primary advertisements, not proof of completed payouts. Local/exile media provide otherwise scarce border observations, often from unnamed sources. No source here proves a nationally available informal rate. [S1][s1] [S2][s2] [S3][s3] [S4][s4] [S9][s9] [S10][s10] [S11][s11] [S12][s12] [S13][s13] [S14][s14] [S15][s15] [S16][s16]

Only a small set of dated market observations survived checking. Coverage is particularly thin for 2025 and recent 2026 months. No interpolation, reconstructed citation, private individual’s identifying information or unsourced exact-date quote is included. Searches and retrieval failures are recorded below.

## References and verification register

All URLs were retrieved or searched on **17 Nov 2026**. “Undated” means no publication date was established, not publication on retrieval day. A = primary evidence for its own contents; B = useful supporting evidence; C = qualified/context only. None of the rate reports is a peer-reviewed study.

| ID | Source and publication/update date | Tier; assessment |
|---|---|---|
| S1 | [CBM, Reference Exchange Rate][s1], table **17 Nov 2026** | Primary/official data; A for published reference and indicative cross-rates. |
| S2 | [CB Bank, Online Trading Platform / Worker Remittance][s2], **17 Nov 2026** | Primary bank data; A for board, not guaranteed payout. |
| S3 | [Ministry of Labour, Notification 108/2024][s3], **28 Aug 2024**, posted **6 Sep 2024** | Primary/official notice via state Ministry of Information; A for text, not enforcement evidence. |
| S4 | [Institute for Strategic Policy / Nelson Mandela Center, Formalizing Myanmar Worker Remittances from Thailand][s4], **Sep 2026**; [publisher lists 20 Sep][isp-date] | Think tank/policy brief, **not ISP-Myanmar**; B for synthesis, C for uncorroborated mandatory-rate assertion. Policy reform perspective. Lead-supplied pp. 5–6 observations retained and independently re-read. |
| S5 | [CBM API documentation][s5], **undated**; [latest][api-latest] observed **17 Nov 2026**, [history][api-history] effective **3 Nov 2026** | Primary/official; documentation read here, endpoint responses retained as the lead’s observation. |
| S6 | [CBM, FX Market Online Trading Platform Data][s6], **5 Nov 2026** | Primary/official data; A for table. |
| S7 | [CBM, FX Market Online Trading Platform Data][s7], **21 May 2026** | Primary/official data; A for table. |
| S8 | [KBZ, Announcement][s8], **22 Mar 2026**, page also shows **24 Mar** update; worker rate effective **20 Mar** | Primary bank announcement; A for product distinction. |
| S9 | [KIC via BNI, Downward Spiral of Myanmar Kyats…][s9], **21 Jul 2023** | Established ethnic/community news; B for attributed quote, C for exact-day use. |
| S10 | [DMG, News of new banknote prompts temporary closure…][s10], **24 Jul 2023** | Established regional media; B for attributed quote; closure limits executable-price inference. |
| S11 | [Eleven, Rising Thai baht and continued highway closure…][s11], **21 May 2024** | Established news; B; specific observation date, unnamed market sources. |
| S12 | [Eleven, Record high Thai Baht exchange rate…][s12], **22 Jul 2024** | Established news; B; specific observation date. |
| S13 | [Thai DITP Yangon office, Myanmar construction-materials report 2567][s13], **2024**, publication day unstated; §1.7 table **10 Sep 2024** | Primary/official report quoting MMP/CBM; B for reproduced market observation. |
| S14 | [Irrawaddy, Kyat Slump Disrupts Thai Border Trade…][s14-original], **5 Nov 2026**; [full republication][s14], date confirmed by [publisher feed][s14-date] | Established exile news; accessed via **partisan CRPH Support Group Norway** republication. C; original returned 403. Not independent corroboration. |
| S15 | [SHAN, Falling Kyat and Rising Prices…][s15], **10 Nov 2026** | Established ethnic/exile news; C for THB benchmark owing to ambiguous date/direction. |
| S16 | [MMP, Terms & Conditions][s16], updated **27 Oct 2026**; [website][mmp-home] undated | Other: commercial data provider; A for own methodology disclaimer, market accuracy unverified. |
| S17 | [AMRO, Remittances in Myanmar: Recent Developments and Outlook][s17], **23 Jul 2024**, §III / footnote 14 | International organisation; B, historical institutional context. |
| S18 | [CBM Instruction 5/2019][s18], **4 Feb 2019** | Primary/official; A for original reference-rate purpose, not current universal application. |
| S19 | [GNLM, Customs Dept sets dollar-kyat exchange rate…][s19], **11 Jan 2025 newspaper**, p. 12 | Official/state media; B for reported customs change; searchable newspaper copy used. |
| S20 | [Lincoln Legal, Newsletter 164][s20], **8 Aug 2024**, pp. 1–2 | Other: professional legal commentary; C for expressly qualified, older rate interpretation. |
| S21 | [DVB, Traders in Karen State complain…][s21], **21 Mar 2025** | Established exile news; B for reported market level, C for exact-date use. |
| S22 | [KBZ, fixed-deposit terms][s22], **undated**; file version name **20220503**, upload path **Jun 2022**, §2.1 | Primary bank document; A for lakh definition only. |
| S23 | [Wise THB/MMK converter][s23], **undated**, retrieved **17 Nov 2026** | Primary commercial display; A for observed display, upstream source unverified. |
| S24 | [XE THB/MMK converter][s24], **undated**, retrieved **17 Nov 2026** | Primary commercial display; same limitation. |
| S25 | [Ria THB/MMK converter][s25], updated **17 Nov 2026** | Primary commercial display; explicitly reference only. |
| S26 | [Coinbase THB/MMK converter][s26], **undated**, retrieved **17 Nov 2026** | Primary commercial display; upstream source unverified. |
| S27 | [SetLive API documentation][s27], **undated**, searched **17 Nov 2026** | Other: commercial API documentation; indexed text verified, direct fetch 403; **not verified rate data**. |
| S28 | [EGCurrency MMK page][s28], [iMyanmarLink][imyanmar], both **undated**, retrieved **17 Nov 2026** | Other: aggregators; no usable quote obtained. |
| S29 | [fx-rate.net THB/MMK][s29], display **17 Nov 2026** | Other: converter; observed value verified, upstream source unverified. |

[s1]: https://forex.cbm.gov.mm/index.php/fxrate
[s2]: https://www.cbbank.com.mm/en/online-trading-platform
[s3]: https://www.moi.gov.mm/moi%3Aeng/news/15325
[s4]: https://www.ispadvisory.com/wp-content/uploads/2026/09/Myanmar-Formalizing-Worker-Remittances-from-Thailand-1-final.pdf
[isp-date]: https://www.ispadvisory.com/our-work/
[s5]: https://forex.cbm.gov.mm/api/
[api-latest]: https://forex.cbm.gov.mm/api/latest
[api-history]: https://forex.cbm.gov.mm/api/history/03-11-2026
[s6]: https://www.cbm.gov.mm/sites/default/files/FX%20Market%20Online%20Trading%20Platform%20Data%20%285-11-2026%29_0.pdf
[s7]: https://www.cbm.gov.mm/sites/default/files/inline-files/FX%20Market%20Online%20Trading%20Platform%20Data%20%2821-5-2026%29.pdf
[s8]: https://www.kbzbank.com/en/blog/announcements-en/announcement-2/
[s9]: https://www.bnionline.net/en/news/downward-spiral-myanmar-kyats-against-thai-bath-and-us-dollar-100-kyats-could-soon-equate-1
[s10]: https://www.dmediag.com/news/newpoxcg.html
[s11]: https://elevenmyanmar.com/news/rising-thai-baht-and-continued-highway-closure-force-myawady-border-traders-to-halt-business
[s12]: https://elevenmyanmar.com/news/record-high-thai-baht-exchange-rate-in-myawady-causes-prices-to-double-slows-border-trade?language=my
[s13]: https://files-website.ditp.go.th/%E0%B9%80%E0%B8%88%E0%B8%B2%E0%B8%B0%E0%B8%A5%E0%B8%B6%E0%B8%81%E0%B8%95%E0%B8%A5%E0%B8%B2%E0%B8%94%E0%B9%82%E0%B8%A5%E0%B8%81/2567_2dab668a0e.pdf
[s14-original]: https://www.irrawaddy.com/business/kyat-slump-disrupts-thai-border-trade-as-import-costs-rise.html
[s14]: https://www.crphsupportgroup.no/post/kyat-slump-disrupts-thai-border-trade-as-import-costs-rise
[s14-date]: https://www.irrawaddy.com/feed/business
[s15]: https://english.shannews.org/archives/30438
[s16]: https://myanmarmarketprice.com/terms
[mmp-home]: https://myanmarmarketprice.com/
[s17]: https://amro-asia.org/wp-content/uploads/2024/07/AMRO-Analytical-Note_Remittances-in-Myanmar-Recent-Developments-and-Outlook.pdf
[s18]: https://www.cbm.gov.mm/sites/default/files/instruction_5-2019_english.pdf
[s19]: https://uzo.sakura.ne.jp/burma/nlm/nlm_data/gnlm_2025/gnlm_01_2025/gnlm_11_01_2025.pdf
[s20]: https://www.lincolnmyanmar.com/wp-content/uploads/2024/08/Lincoln-Newsletter-164.pdf
[s21]: https://english.dvb.no/traders-in-karen-state-complain-about-regime-crackdown-on-illegal-goods/
[s22]: https://www.kbzbank.com/wp-content/uploads/2022/06/TC-Fixed-Deposit-Account-on-im-Banking-Eng-Clean-Final-20220503.pdf
[s23]: https://wise.com/gb/currency-converter/thb-to-mmk-rate
[s24]: https://www.xe.com/currencyconverter/convert/?Amount=1&From=THB&To=MMK
[s25]: https://www.riamoneytransfer.com/en-in/rates-conversion/?Amount=200&From=THB&To=MMK
[s26]: https://www.coinbase.com/en-sg/converter/thb/mmk
[s27]: https://setlive.myanmarnode.com/en/api-docs
[s28]: https://egcurrency.com/en/currency/mmk
[imyanmar]: https://imyanmarlink.com/
[s29]: https://fx-rate.net/THB/MMK/

## Devil's advocate check

**Strongest objection:** A quoted border rate may be unavailable to the worker, refer to the reverse transaction, or omit delivery and cash-out costs. Comparing it with a completed remittance can invent an apparent loss. MMP itself says indicative prices may differ from dealer offers; the recent media quotes also disagree. [S16][s16] [S14][s14] [S15][s15]

**What would change the conclusion:** Same-day, same-direction quotes and anonymised completed transfers for identical amounts and payout methods, including all fees. If a formal provider matches or beats an accessible informal option, RemitLens must show that result. Evidence that mandatory transfers consistently use a separate rate would justify a separate calculation; current bank advertising alone does not. [S2][s2] [S3][s3] [S4][s4]

**Review outcome:** Retain the four-category distinction. Reject the old assumption that official remittances necessarily pay the reference rate. Keep the compulsory-rate question open at transaction level, and prohibit exact-date loss claims from period-only or ambiguous market observations. [S1][s1] [S2][s2] [S3][s3] [S4][s4] [S14][s14] [S15][s15]

## Could not verify

- **Universal 2025–2026 mandatory conversion rate, including the “about 125” lead:** searched English/Thai terms, the labour notice, bank announcements and ISP. The online rate itself is verified; its universal application to mandatory transfers is not. No completed worker transaction or primary rate order was obtained. [S2][s2] [S3][s3] [S4][s4] [S6][s6] [S8][s8]
- **October 2026 informal 129→139 MMK/THB lead:** located a [T&S summary](https://www.ts-asset-mgmt.com/report/mm/2026-10-15-myanmar-kyat-informal-rate-weakens-after-central-bank-borrowing-vote) citing an Irrawaddy report dated **15 Oct 2026**, and an indexed Burmese publisher post. The linked originals returned 403; exact quote dates were not established. Excluded from the benchmark table.
- **A dependable public informal THB API or gold-shop feed:** searched English/Burmese market and gold-price pages, MMP, EGCurrency and SetLive. API documentation is not evidence of reliable underlying quotes; no candidate passed provenance, dated-THB and transaction-direction checks. [S16][s16] [S27][s27] [S28][s28]
- **Converters’ upstream CBM lineage:** observed all five displays, but did not find evidence establishing direct CBM sourcing for each. Reject “all copy the CBM official rate” as a proven claim. [S23][s23] [S24][s24] [S25][s25] [S26][s26] [S29][s29]
- **CBM API operational guarantees:** retained the lead’s two endpoint observations; did not test CORS, availability, archive completeness or all currency units. No live integration was built. [S5][s5]
- **A universal 2.5% hundi fee or a precise current nationwide market rate:** not established by the checked rate sources; neither is an input to the calculations. [S9][s9] [S10][s10] [S11][s11] [S12][s12] [S13][s13] [S14][s14] [S15][s15] [S16][s16]
