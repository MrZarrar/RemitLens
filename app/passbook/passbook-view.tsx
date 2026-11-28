"use client";

import Link from "next/link";
import { PrivateAmounts } from "../components/amount-privacy";
import { ExportEntries } from "./export-entries";
import { EntryDetails } from "./entry-details";
import { entryStatus } from "@/lib/ledger/entry";
import { useEffect, useState } from "react";
import type { Dictionary, Language } from "@/lib/i18n/server";
import { formatDate, formatNumber } from "@/lib/i18n/format";
import { differenceKyat, kyatForComparison, passbookTotals, rateGot, type Rate } from "@/lib/ledger/calc";
import { takeJustSaved, type Entry } from "@/lib/demo-entries";
import { loadEntries, loadRates, type SavedTo } from "@/lib/ledger/store";
import { isCloudConfigured } from "@/lib/supabase/client";
import { Icon } from "../components/line-icon";
import { BenchmarkNote, benchmarksFor, RateScale } from "../components/rate-scale";
import { Difference, SampleBadge } from "../components/ui";

export function PassbookView({ d, lang, sample }: { d: Dictionary; lang: Language; sample: Entry[] }) {
  const [ledger, setLedger] = useState<{ entries: Entry[]; from: SavedTo; rates: Rate[]; fresh: string | null } | null>(null);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [showSample, setShowSample] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([loadEntries(), loadRates()]).then(([result, rates]) => {
      if (active) setLedger({ ...result, rates, fresh: takeJustSaved() });
    });
    return () => { active = false; };
  }, []);

  const heading = <div className="page-heading"><h1>{d.passbookTitle}</h1>{<SampleBadge d={d} />}</div>;
  if (!ledger) return <>{heading}<ol className="ledger" aria-busy="true" /></>;

  const { rates, fresh } = ledger;
  const entries = [...(ledger.entries.length ? ledger.entries : showSample ? sample : [])].sort((a, b) => b.date.localeCompare(a.date));
  const coverBenchmarks = benchmarksFor(rates, entries[0]?.date ?? "");
  const totals = passbookTotals(entries, rates);

  return <>
    {heading}
    <PrivateAmounts d={d}>
    {ledger.entries.length === 0 && <div className="empty-passbook"><p>{d.emptyPassbook}</p><Link className="button primary" href="/capture">{d.captureTitle}</Link><button className="button quiet" type="button" onClick={() => setShowSample(!showSample)}>{showSample ? d.hideSamples : d.viewSamples}</button></div>}
    {entries.length > 0 && <section className="cover" aria-label={d.passbookTitle}>
      <p className="cover-label">{d.totalBahtSent}</p>
      <p className="cover-number">{formatNumber(totals.bahtSent, 0)} <span className="unit">THB</span></p>
      <p className="cover-pending">{d.fieldFee}: {formatNumber(totals.feesBaht)} THB · {d.totalPaid}: {formatNumber(totals.bahtSent + totals.feesBaht)} THB</p>
      <div className="cover-split">
        <div>
          <p className="cover-label">{d.totalKyatReceived}</p>
          <p className="cover-sub">{formatNumber(totals.kyatReceived, 0)} <span className="unit">MMK</span></p>
          {totals.kyatPromisedPending > 0 && <p className="cover-pending">+ {formatNumber(totals.kyatPromisedPending, 0)} MMK {d.promisedNotConfirmed}</p>}
        </div>
        <div>
          <p className="cover-label">{d.totalDifferenceWithFees}</p>
          <Difference d={d} value={totals.totalDifferenceKyat} />
        </div>
      </div>
      {totals.kyatPromisedPending > 0 && <p className="cover-pending">{d.provisionalComparison}</p>}
      {totals.entriesWithoutBenchmark > 0 && <p className="cover-pending">{d.missingComparisons.replace("{count}",String(totals.entriesWithoutBenchmark))}</p>}
      <p className="cover-label cover-scale-label">{d.yourAverage}: <b>{formatNumber(totals.averageRate, 1)}</b></p>
      <RateScale d={d} benchmarks={coverBenchmarks} marks={[{ label: d.scaleYou, rate: totals.averageRate, strong: true }]} />
    </section>}
    {isCloudConfigured() ? <BenchmarkNote d={d} lang={lang} benchmarks={coverBenchmarks} /> : <p className="benchmark-note">{d.benchmarkNote}</p>}

    <p className="storage-note" role="status">{ledger.from === "cloud" ? d.storageCloud : d.storageSession}</p>
    <ExportEntries entries={ledger.entries} d={d} lang={lang} />
    <ol className="ledger">
      {entries.map((e, i) => {
        const benchmarks = benchmarksFor(rates, e.date);
        const { border } = benchmarks;
        const kyat = kyatForComparison(e);
        const rate = kyat === null ? null : rateGot(kyat, e.bahtPaid);
        const isFresh = e.id !== undefined && e.id === fresh;
        return <li key={e.id ?? `${e.date}-${i}`} className={`ledger-row ${isFresh ? "is-fresh" : ""}`}>
          <time className={`ledger-date ${isFresh ? "stamp-play" : ""}`} dateTime={e.date}>{formatDate(e.date, lang)}{isFresh && <span className="ledger-date-confirmed">{d.stampConfirmed}</span>}</time>
          <div className="ledger-main">
            <p className="ledger-broker">{e.broker || "−"}</p>
            <p className="ledger-flow">
              <span>{formatNumber(e.bahtPaid, 0)} <span className="unit">THB</span></span>
              <Icon name="arrow" />
              <span>{formatNumber(kyat, 0)} <span className="unit">MMK</span></span>
            </p>
            <p className="entry-status">{entryStatus(e) === "awaiting" ? d.statusAwaiting : entryStatus(e) === "less" ? d.statusLess : d.statusReceived}</p>
            <button className="button quiet compact-action" type="button" onClick={() => setSelected(e)}>{d.viewDetails}</button>
            {border && border !== coverBenchmarks.border && <BenchmarkNote d={d} lang={lang} benchmarks={benchmarks} />}
            <Difference d={d} value={kyat === null || !border ? null : differenceKyat(e.bahtPaid, border.kyatPerBaht, kyat)} />
          </div>
          <div className="ledger-rate">
            <p>{formatNumber(rate, 1)}</p>
            <RateScale d={d} benchmarks={benchmarks} compact marks={[{ label: e.broker, rate, strong: true }]} />
          </div>
        </li>;
      })}
    </ol>
    {selected && <EntryDetails entry={selected} from={ledger.from} d={d} lang={lang} onClose={() => setSelected(null)}
      onUpdate={entry => { setLedger({...ledger,entries:ledger.entries.map(e => e.id === entry.id ? entry : e)}); setSelected(null); }}
      onDelete={id => { setLedger({...ledger,entries:ledger.entries.filter(e => e.id !== id)}); setSelected(null); }} />}
    </PrivateAmounts>
  </>;
}
