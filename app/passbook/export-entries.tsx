"use client";
import { useState } from "react";
import type { Entry } from "@/lib/demo-entries";
import type { Dictionary, Language } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { entriesCsv } from "@/lib/ledger/export";

export function ExportEntries({entries,d,lang}:{entries:Entry[];d:Dictionary;lang:Language}) {
  const [selected,setSelected] = useState<string[]>([]);
  const [agreed,setAgreed] = useState(false);
  const [error,setError] = useState(false);
  const chosen = entries.filter(e=>e.id && selected.includes(e.id));
  function download() {
    if (!agreed || !chosen.length) return;
    try {
      const url=URL.createObjectURL(new Blob(["\uFEFF"+entriesCsv(chosen)],{type:"text/csv;charset=utf-8"}));
      const link=document.createElement("a");link.href=url;link.download="remitlens-records.csv";
      document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setError(false);setAgreed(false);
    } catch {setError(true);}
  }
  if (!entries.length) return null;
  return <details className="export-panel"><summary>{d.exportRecords}</summary>
    <p className="field-hint">{d.exportNote}</p>
    {entries.map((entry,index)=>entry.id && <label className="check-option" key={entry.id}>
      <input type="checkbox" checked={selected.includes(entry.id)} onChange={e=>setSelected(e.target.checked?[...selected,entry.id!]:selected.filter(id=>id!==entry.id))}/>
      {d.entryNumber} {index+1}: {formatDate(entry.date,lang)}
    </label>)}
    <label className="check-option"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/>{d.exportConsent}</label>
    <button className="button quiet" type="button" disabled={!agreed || !chosen.length} onClick={download}>{d.downloadCsv}</button>
    {error && <p role="alert">{d.exportFailed}</p>}
  </details>;
}
