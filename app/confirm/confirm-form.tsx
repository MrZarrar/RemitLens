"use client";

import Link from "next/link";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary, Language } from "@/lib/i18n/server";
import { formatDate, formatNumber } from "@/lib/i18n/format";
import { differenceKyat, differencePercent, rateGot, type Rate } from "@/lib/ledger/calc";
import type { BrokerDirectory } from "@/lib/broker-directory";
import { changeBroker, suggestBroker } from "@/lib/broker-suggestion";
import { sampleBenchmarks, sampleProposal } from "@/lib/sample-data";
import { loadRates, saveEntry, shareRate } from "@/lib/ledger/store";
import { isCloudConfigured } from "@/lib/supabase/client";
import { takeExtractResult } from "@/lib/extraction/handoff";
import type { Confidence, ExtractResponse, ProposalField } from "@/lib/extraction/schema";
import { Icon } from "../components/line-icon";
import { BenchmarkNote, benchmarksFor, RateScale } from "../components/rate-scale";
import { Difference, SampleBadge, Stamp } from "../components/ui";
import styles from "./confirm.module.css";

type NumberKey = "bahtPaid" | "fee" | "kyatPromised" | "kyatReceived";
type Values = Record<NumberKey | "date", string>;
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

export function ConfirmForm({ d, lang, manual = false, directory: directoryRequest }: {
  d: Dictionary; lang: Language; manual?: boolean; directory?: Promise<BrokerDirectory>;
}) {
  const router = useRouter();
  const [directoryResult, setDirectoryResult] = useState<{
    request: Promise<BrokerDirectory>; value: BrokerDirectory | null;
  }>();
  const directory = directoryResult?.request === directoryRequest ? directoryResult?.value : undefined;
  useEffect(() => {
    if (!directoryRequest) return;
    let active = true;
    const resolve = (value: BrokerDirectory | null) => {
      if (active) setDirectoryResult({ request: directoryRequest, value });
    };
    // Observe the streamed public catalogue without suspending the private form.
    void directoryRequest.then(resolve, () => resolve(null));
    return () => { active = false; };
  }, [directoryRequest]);
  const [sharing, setSharing] = useState(false);
  const [broker, dispatchBroker] = useReducer(changeBroker, { nickname: manual ? "" : sampleProposal.broker, selection: null });
  const brokerInput = useRef<HTMLInputElement>(null);
  const canShare = isCloudConfigured() && directory?.source === "cloud" && directory.brokers.length > 0;
  const selected = canShare ? directory.brokers.find(b => b.key === broker.selection?.key) : undefined;
  const catalogue = directory?.brokers;
  const suggestion = useMemo(() => catalogue ? suggestBroker(broker.nickname, catalogue) : null, [broker.nickname, catalogue]);
  const replacesManualChoice = selected && broker.selection?.via === "manual" && selected.key !== suggestion?.key;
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
    bahtPaid: "", fee: "", kyatPromised: "", kyatReceived: "", date: today(),
  } : {
    bahtPaid: text(sampleProposal.bahtPaid), fee: text(sampleProposal.fee),
    kyatPromised: text(sampleProposal.kyatPromised), kyatReceived: text(sampleProposal.kyatReceived),
    date: String(sampleProposal.date),
  });

  useEffect(() => {
    // The capture screen leaves the reader's answer in sessionStorage, which only exists in the browser.
    const result = takeExtractResult() as ExtractResponse | null;
    if (manual || !result) return;
    dispatchBroker({ type: "edit", nickname: "" });
    /* eslint-disable react-hooks/set-state-in-effect */
    if (result.status === "ok") {
      const p = result.proposal;
      setValues({ bahtPaid: text(p.bahtPaid), fee: text(p.fee), kyatPromised: text(p.kyatPromised), kyatReceived: text(p.kyatReceived), date: p.date });
      setConfidence(p.confidence);
      setMode("photo");
    } else {
      setValues({ bahtPaid: "", fee: "", kyatPromised: "", kyatReceived: "", date: today() });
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
    if (saving || rate === null || (canShare && sharing && !selected)) return;
    setSaving(true);
    const { id, savedTo } = await saveEntry({
      source: mode,
      date: values.date, broker: broker.nickname.trim(), bahtPaid: baht, fee: num("fee") || 0,
      kyatPromised: Number.isFinite(promised) ? promised : null, kyatReceived: Number.isFinite(received) ? received : null,
    });
    if (sharing && selected && savedTo === "cloud") await shareRate(id, selected.key);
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
            <input id="broker" type="text" ref={brokerInput} value={broker.nickname} aria-describedby="broker-hint"
              onChange={(event) => dispatchBroker({ type: "edit", nickname: event.target.value })} />
          </div>
        </div>
        <p id="broker-hint" className="field-hint">{d.fieldBrokerHint}</p>
        <div role="status" className="field-hint">
          {directoryRequest && directory === undefined ? d.brokerDirectoryLoading
            : directory === null || directory?.source === "sample" ? d.brokerDirectoryOffline
            : directory?.brokers.length === 0 ? d.brokerDirectoryEmpty : null}
        </div>
        <div aria-live="polite">
          {suggestion && <div className={styles.suggestion}>
            <button type="button" className="button secondary" disabled={saving}
              aria-describedby={replacesManualChoice ? "broker-suggestion-hint" : undefined}
              onClick={() => {
                dispatchBroker({ type: "accept", label: suggestion.label, key: canShare ? suggestion.key : undefined });
                brokerInput.current?.focus();
              }}>
              {d.brokerSuggestion.replace("{broker}", () => suggestion.label)}
              {suggestion.is_sample && <SampleBadge d={d} />}
            </button>
            {replacesManualChoice && <p id="broker-suggestion-hint" className="field-hint">{d.brokerSuggestionChangesShare}</p>}
          </div>}
        </div>
      </div>

      {canShare && <div className={`field ${styles.share}`}>
        <label htmlFor="share-rate">
          <input id="share-rate" type="checkbox" checked={sharing} disabled={saving}
            onChange={event => {
              setSharing(event.target.checked);
              if (!event.target.checked && broker.selection?.via === "manual") dispatchBroker({ type: "select", key: "" });
            }} />
          {d.shareRate}
        </label>
        {sharing && <>
          <label htmlFor="share-broker">{d.shareBroker}</label>
          <select id="share-broker" required value={selected?.key ?? ""} disabled={saving} aria-describedby="share-note"
            onChange={event => dispatchBroker({ type: "select", key: event.target.value })}>
            <option value="">{d.shareBrokerChoose}</option>
            {directory.brokers.map(b => <option key={b.key} value={b.key}>{b.label}{b.is_sample ? ` · ${d.sampleBadge}` : ""}</option>)}
          </select>
          <p id="share-note" className="field-hint">{d.shareRateNote} {d.shareBrokerIndependent}</p>
        </>}
      </div>}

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
