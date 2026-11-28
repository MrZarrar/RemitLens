"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary, Language } from "@/lib/i18n/server";
import { formatDate, formatNumber } from "@/lib/i18n/format";
import { differenceKyat, differencePercent, rateGot, type Rate } from "@/lib/ledger/calc";
import { COMMUNITY_BROKERS, sampleBenchmarks, sampleProposal } from "@/lib/sample-data";
import { loadRates, saveEntry, shareRate } from "@/lib/ledger/store";
import { isCloudConfigured } from "@/lib/supabase/client";
import { takeExtractResult } from "@/lib/extraction/handoff";
import type { Confidence, ExtractResponse, ProposalField } from "@/lib/extraction/schema";
import { Icon } from "../components/line-icon";
import { BenchmarkNote, benchmarksFor, RateScale } from "../components/rate-scale";
import { PaymentBreakdown } from "../components/payment-breakdown";
import { Difference, SampleBadge, Stamp } from "../components/ui";

type NumberKey = "bahtPaid" | "fee" | "kyatPromised" | "kyatReceived";
type Values = Record<NumberKey | "date" | "broker", string>;
// manual: direct typing or a refused read; photo: proposed values; sample: explicit demo values.
type Mode = "sample" | "photo" | "manual";

const text = (n: number | null) => (n === null ? "" : formatNumber(n));
const allHigh: Record<ProposalField, Confidence> = { date: "high", bahtPaid: "high", fee: "high", kyatPromised: "high", kyatReceived: "high" };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

function noticeFor(result: Exclude<ExtractResponse, { status: "ok" }>, d: Dictionary) {
  switch (result.reason) {
    case "not_a_record": return d.extractNotARecord;
    case "id_document": return d.extractIdDocument;
    case "unreadable": return d.extractUnreadable;
    case "several_transfers": return d.extractSeveral;
    default: return d.extractUnavailable;
  }
}

export function ConfirmForm({ d, lang, manual = false }: { d: Dictionary; lang: Language; manual?: boolean }) {
  const router = useRouter();
  const [sharing, setSharing] = useState(false);
  const [brokerKey, setBrokerKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [rates, setRates] = useState<Rate[]>([]);
  useEffect(() => {
    if (isCloudConfigured()) loadRates().then(setRates);
  }, []);
  const [saved, setSaved] = useState(false);
  const [mode, setMode] = useState<Mode>(manual ? "manual" : "sample");
  const [notice, setNotice] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Record<ProposalField, Confidence>>(manual ? allHigh : sampleProposal.confidence);
  const [values, setValues] = useState<Values>(() => manual ? {
    bahtPaid: "", fee: "", kyatPromised: "", kyatReceived: "", date: today(), broker: "",
  } : {
    bahtPaid: text(sampleProposal.bahtPaid), fee: text(sampleProposal.fee),
    kyatPromised: text(sampleProposal.kyatPromised), kyatReceived: text(sampleProposal.kyatReceived),
    date: String(sampleProposal.date), broker: String(sampleProposal.broker),
  });

  useEffect(() => {
    // The capture screen leaves the reader's answer in sessionStorage, which only exists in the browser.
    const result = takeExtractResult() as ExtractResponse | null;
    if (manual || !result) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    if (result.status === "ok") {
      const p = result.proposal;
      setValues({ bahtPaid: text(p.bahtPaid), fee: text(p.fee), kyatPromised: text(p.kyatPromised), kyatReceived: text(p.kyatReceived), date: p.date, broker: "" });
      setConfidence(p.confidence);
      setMode("photo");
    } else {
      setValues({ bahtPaid: "", fee: "", kyatPromised: "", kyatReceived: "", date: today(), broker: "" });
      setConfidence(allHigh);
      setNotice(noticeFor(result, d));
      setMode("manual");
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [d, manual]);

  const num = (key: NumberKey) => (values[key].trim() === "" ? NaN : Number(values[key].replaceAll(",", "")));
  const baht = num("bahtPaid");
  const promised = num("kyatPromised");
  const received = num("kyatReceived");
  // Compare what arrived if it is known; otherwise what was promised, and say so.
  const kyat = Number.isFinite(received) ? received : promised;
  const onlyPromised = !Number.isFinite(received) && Number.isFinite(promised);
  const benchmarks = isCloudConfigured() ? benchmarksFor(rates, values.date) : undefined;
  const benchmark = benchmarks ? benchmarks.border?.kyatPerBaht ?? NaN : sampleBenchmarks.border.rate;
  const rate = rateGot(kyat, baht);
  const fields = [
    { key: "bahtPaid", label: d.fieldBahtPaid, unit: "THB", required: true },
    { key: "fee", label: d.fieldFee, unit: "THB", required: false },
    { key: "kyatPromised", label: d.fieldKyatPromised, unit: "MMK", required: false },
    { key: "kyatReceived", label: d.fieldKyatReceived, unit: "MMK", required: false, hint: d.fieldKyatReceivedHint },
  ] as const;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving || rate === null) return;
    setSaving(true);
    const { id, savedTo } = await saveEntry({
      source: mode,
      date: values.date, broker: values.broker.trim(), bahtPaid: baht, fee: num("fee") || 0,
      kyatPromised: Number.isFinite(promised) ? promised : null, kyatReceived: Number.isFinite(received) ? received : null,
    });
    if (sharing && savedTo === "cloud") await shareRate(id, brokerKey);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSaved(true);
    setTimeout(() => router.push("/passbook"), reduced ? 0 : 900);
  }

  const low = (key: ProposalField) => mode === "photo" || mode === "sample" ? confidence[key] === "low" : false;

  return <>
    <div className="page-heading"><h1>{d.confirmTitle}</h1>{mode === "sample" && <SampleBadge d={d} />}</div>
    {notice && <p className="capture-problem" role="status"><Icon name="alert" />{notice}</p>}
    <p className="intro">{mode === "manual" ? d.confirmIntroManual : d.confirmIntro}</p>
    {mode === "sample" && <p className="sample-note">{d.confirmSampleNote}</p>}
    <form onSubmit={save} className="ledger-form">
      <div className="fields">
        {fields.map((field) => {
          const { key, label, unit, required } = field;
          const isLow = low(key);
          const hint = "hint" in field ? field.hint : undefined;
          return <div key={key} className={`field ${isLow ? "field-low" : ""}`}>
            <label htmlFor={key}><span>{label}</span>{!isLow && mode !== "manual" && values[key] !== "" && <Icon name="check" className="confidence-check" />}</label>
            {isLow && <p className="check-note" id={`${key}-confidence`}><Icon name="alert" />{d.checkThis}</p>}
            <div className="input-wrap"><input id={key} lang="en" type="text" inputMode="decimal" required={required} value={values[key]}
              aria-describedby={[isLow ? `${key}-confidence` : "", hint ? `${key}-hint` : ""].filter(Boolean).join(" ") || undefined}
              onChange={(event) => {
                const raw = event.target.value.replaceAll(",", "");
                if (/^\d*(\.\d{0,2})?$/.test(raw)) setValues({ ...values, [key]: event.target.value });
              }}
              onBlur={() => {
                const raw = values[key].replaceAll(",", "");
                if (raw && Number.isFinite(Number(raw))) setValues({ ...values, [key]: formatNumber(Number(raw)) });
              }} /><span className="input-unit">{unit}</span></div>
            {hint && <p id={`${key}-hint`} className="field-hint">{hint}</p>}
          </div>;
        })}
        <div className="field-pair">
          <div className={`field ${low("date") ? "field-low" : ""}`}>
            <label htmlFor="date"><span>{d.fieldDate}</span>{!low("date") && mode !== "manual" && <Icon name="check" className="confidence-check" />}</label>
            {low("date") && <p className="check-note" id="date-confidence"><Icon name="alert" />{d.checkThis}</p>}
            <input id="date" lang="en" type="date" required value={values.date} aria-describedby={low("date") ? "date-confidence" : undefined}
              onChange={(event) => setValues({ ...values, date: event.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="broker"><span>{d.fieldBroker}</span></label>
            <input id="broker" type="text" value={values.broker} aria-describedby="broker-hint" onChange={(event) => setValues({ ...values, broker: event.target.value })} />
          </div>
        </div>
        <p id="broker-hint" className="field-hint">{d.fieldBrokerHint}</p>
      </div>

      {isCloudConfigured() && <div className="field">
        <label htmlFor="share-rate">
          <input id="share-rate" type="checkbox" checked={sharing} disabled={saving}
            onChange={event => setSharing(event.target.checked)} />
          {d.shareRate}
        </label>
        {sharing && <>
          <label htmlFor="share-broker">{d.shareBroker}</label>
          <select id="share-broker" required value={brokerKey} disabled={saving} aria-describedby="share-note"
            onChange={event => setBrokerKey(event.target.value)}>
            <option value="">{d.shareBrokerChoose}</option>
            {COMMUNITY_BROKERS.map(b => <option key={b.key} value={b.key}>{b.label}</option>)}
          </select>
          <p id="share-note" className="field-hint">{d.shareRateNote}</p>
        </>}
      </div>}

      <PaymentBreakdown d={d} principal={Number.isFinite(baht) ? baht : null} fee={Number.isFinite(num("fee")) ? num("fee") : null}
        promised={Number.isFinite(promised) ? promised : null} received={Number.isFinite(received) ? received : null} />
      <section className="result" aria-live="polite" aria-atomic="true">
        <div className="result-top">
          <div>
            <h2>{d.resultRateGot}</h2>
            <p className="hero-number">{formatNumber(rate)}</p>
            <p className="result-unit">{d.kyatPerBaht}{onlyPromised && <> · {d.promisedNotConfirmed}</>}</p>
          </div>
          {saved && <Stamp d={d} date={formatDate(values.date, lang)} play />}
        </div>
        <RateScale d={d} benchmarks={benchmarks} marks={[{ label: d.scaleYou, rate, strong: true }]} />
        <div className="result-difference">
          <h3>{d.resultDifference}</h3>
          <Difference d={d} value={differenceKyat(baht, benchmark, kyat)} percent={differencePercent(baht, benchmark, kyat)} />
        </div>
      </section>
      {benchmarks ? <BenchmarkNote d={d} lang={lang} benchmarks={benchmarks} /> : <p className="benchmark-note">{d.benchmarkNote}</p>}

      <div className="form-actions">
        <button className="button primary" type="submit" disabled={saving || rate === null}>{d.confirmSave}</button>
        <Link className="button quiet" href="/capture">{d.confirmRestart}</Link>
      </div>
      <p className="save-note">{isCloudConfigured() ? d.confirmSavedPrivately : d.confirmNotSaved}</p>
    </form>
  </>;
}
