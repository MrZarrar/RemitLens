"use client";
import Link from "next/link";
import { PrivateAmounts } from "../components/amount-privacy";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n/server";
import { formatNumber } from "@/lib/i18n/format";
import { quotePreview } from "@/lib/ledger/quote";

export function QuoteCalculator({d}:{d:Dictionary}) {
  const [values,setValues] = useState({principal:"",fee:"",rate:""});
  const n = (v:string) => v.trim() === "" ? NaN : Number(v);
  const quote = quotePreview(n(values.principal),n(values.fee),n(values.rate));
  const fields = [["principal",d.fieldBahtPaid,"THB"],["fee",d.fieldFee,"THB"],["rate",d.quotedRate,"MMK/THB"]] as const;
  return <>
    <div className="page-heading"><h1>{d.calculatorTitle}</h1></div>
    <p className="intro">{d.calculatorNote}</p>
    <PrivateAmounts d={d}>
    <div className="fields">{fields.map(([key,label,unit]) => <div className="field" key={key}>
      <label htmlFor={`quote-${key}`}>{label}</label><div className="input-wrap">
        <input id={`quote-${key}`} type="number" inputMode="decimal" min={key === "fee" ? 0 : 0.0001} step="any" value={values[key]} onChange={e=>setValues({...values,[key]:e.target.value})}/><span className="input-unit">{unit}</span>
      </div>
    </div>)}</div>
    <section className="result" aria-live="polite"><h2>{d.estimatedPayout}</h2><p className="hero-number">{formatNumber(quote?.payout ?? null)} <span className="unit">MMK</span></p>
      <dl className="payment-breakdown"><div><dt>{d.totalPaid}</dt><dd>{formatNumber(quote?.totalPaid ?? null)} THB</dd></div><div><dt>{d.effectiveRate}</dt><dd>{formatNumber(quote?.effectiveRate ?? null)} MMK/THB</dd></div></dl>
    </section>
    </PrivateAmounts>
    <p className="benchmark-note">{d.calculatorDisclaimer}</p>
    <Link className="button quiet" href="/capture">{d.captureTitle}</Link>
  </>;
}
