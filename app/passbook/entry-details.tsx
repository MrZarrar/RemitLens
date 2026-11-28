"use client";

import { useUnsavedEntry } from "../components/use-unsaved-entry";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "@/lib/demo-entries";
import type { Dictionary, Language } from "@/lib/i18n/server";
import { formatDate, formatNumber } from "@/lib/i18n/format";
import { entryStatus, entryValues, parseEntry } from "@/lib/ledger/entry";
import { deleteEntry, updateEntry, type SavedTo } from "@/lib/ledger/store";

export function EntryDetails({ entry, from, d, lang, onClose, onUpdate, onDelete }: {
  entry: Entry; from: SavedTo; d: Dictionary; lang: Language;
  onClose: () => void; onUpdate: (entry: Entry) => void; onDelete: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"edit" | "received" | "delete" | null>(null);
  const [values, setValues] = useState(() => entryValues(entry));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = JSON.stringify(values) !== JSON.stringify(entryValues(entry));
  useUnsavedEntry(dirty, d.leaveDraft);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); previous?.focus(); };
  }, []);
  const close = () => { if (!busy && (!dirty || window.confirm(d.leaveDraft))) onClose(); };
  const status = entryStatus(entry);
  const statusText = status === "awaiting" ? d.statusAwaiting : status === "less" ? d.statusLess : d.statusReceived;
  const fields = [
    ["bahtPaid", d.fieldBahtPaid, "THB"], ["fee", d.fieldFee, "THB"],
    ["kyatPromised", d.fieldKyatPromised, "MMK"], ["kyatReceived", d.fieldKyatReceived, "MMK"],
  ] as const;
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    let changed: Entry;
    try { changed = { ...parseEntry(values), id: entry.id, source: entry.source }; }
    catch { setError(d.invalidEntry); return; }
    setBusy(true); setError("");
    try { await updateEntry(changed, from); onUpdate(changed); }
    catch { setError(d.mutationFailed); setBusy(false); }
  }
  async function remove() {
    if (busy || !entry.id) return;
    setBusy(true); setError("");
    try { await deleteEntry(entry.id, from); onDelete(entry.id); }
    catch { setError(d.mutationFailed); setBusy(false); }
  }
  return <dialog ref={dialog} className="entry-dialog" aria-labelledby="entry-title" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="dialog-heading"><h2 id="entry-title">{d.entryDetails}</h2><button className="button quiet compact-action" type="button" disabled={busy} onClick={close}>{d.close}</button></div>
    <p className="entry-status">{statusText}</p>
    <p className="field-hint">{from === "cloud" ? d.storageCloud : d.storageSession}</p>
    {error && <p role="alert" className="capture-problem">{error}</p>}
    {mode === "delete" ? <div className="dialog-actions">
      <p>{d.deleteWarning}</p><p className="field-hint">{d.updateSharedNote}</p>
      <button className="button primary" type="button" disabled={busy} onClick={remove}>{d.deleteConfirm}</button>
      <button className="button quiet" type="button" disabled={busy} onClick={() => setMode(null)}>{d.cancel}</button>
    </div> : mode ? <form onSubmit={save} className="dialog-actions">
      <fieldset disabled={busy}>
        {fields.filter(([key]) => mode === "edit" || key === "kyatReceived").map(([key,label,unit]) => <div className="field" key={key}>
          <label htmlFor={`edit-${key}`}>{label} ({unit})</label>
          <input id={`edit-${key}`} type="number" inputMode="decimal" min={key === "bahtPaid" ? 0.01 : key === "kyatPromised" ? 1 : 0}
            step={unit === "MMK" ? 1 : "0.01"} required={key === "bahtPaid" || key === "fee" || mode === "received"}
            value={values[key]} onChange={e => setValues({...values,[key]:e.target.value})} />
        </div>)}
        {mode === "edit" && <>
          <div className="field"><label htmlFor="edit-date">{d.fieldDate}</label><input id="edit-date" type="date" required value={values.date} onChange={e => setValues({...values,date:e.target.value})} /></div>
          <div className="field"><label htmlFor="edit-broker">{d.fieldBroker}</label><input id="edit-broker" maxLength={40} value={values.broker} onChange={e => setValues({...values,broker:e.target.value})} /></div>
        </>}
      </fieldset>
      <p className="field-hint">{d.updateSharedNote}</p>
      <button className="button primary" disabled={busy} type="submit">{d.saveChanges}</button>
      <button className="button quiet" disabled={busy} type="button" onClick={() => { setValues(entryValues(entry)); setMode(null); setError(""); }}>{d.cancel}</button>
    </form> : <>
      <dl className="payment-breakdown">
        <div><dt>{d.fieldDate}</dt><dd>{formatDate(entry.date,lang)}</dd></div>
        {fields.map(([key,label,unit]) => <div key={key}><dt>{label}</dt><dd>{formatNumber(entry[key])} {unit}</dd></div>)}
        <div><dt>{d.totalPaid}</dt><dd>{formatNumber(entry.bahtPaid + entry.fee)} THB</dd></div>
        <div><dt>{d.fieldBroker}</dt><dd>{entry.broker || "−"}</dd></div>
      </dl>
      {entry.id ? <div className="dialog-actions">
        {entry.kyatReceived === null && <button className="button primary" type="button" onClick={() => setMode("received")}>{d.markReceived}</button>}
        <button className="button quiet" type="button" onClick={() => setMode("edit")}>{d.editEntry}</button>
        <button className="button quiet" type="button" onClick={() => setMode("delete")}>{d.deleteEntry}</button>
      </div> : <p className="field-hint">{d.readonlySamples}</p>}
    </>}
  </dialog>;
}
