"use client";

import Link from "next/link";
import { useHiddenAmounts } from "../components/amount-privacy";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/lib/i18n/server";
import { saveExtractResult, takeExtractResult } from "@/lib/extraction/handoff";
import { Icon } from "../components/line-icon";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // same limit as lib/extraction/sanitize.ts, checked here to save the upload
type Problem = "too_large" | "wrong_type";

export function CaptureOptions({ d }: { d: Dictionary }) {
  const hidden = useHiddenAmounts();
  const router = useRouter();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function read(event: React.ChangeEvent<HTMLInputElement>) {
    const photo = event.target.files?.[0];
    event.target.value = ""; // lets the worker pick the same photo again after a problem
    if (!photo || reading) return;
    if (photo.size > MAX_UPLOAD_BYTES) return setProblem("too_large");

    setProblem(null);
    setReading(true);
    const body = new FormData();
    body.append("photo", photo);
    let result: { status?: string; reason?: string };
    try {
      result = await (await fetch("/api/extract", { method: "POST", body })).json();
    } catch {
      result = { status: "error", reason: "reader_unavailable" };
    }
    if (result.status === "error" && (result.reason === "too_large" || result.reason === "wrong_type")) {
      setReading(false);
      return setProblem(result.reason);
    }
    saveExtractResult(result);
    router.push("/confirm");
  }

  return <>
    <h1>{d.captureTitle}</h1>
    <label className={`viewfinder ${reading ? "is-reading" : ""}`} aria-busy={reading}>
      <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
      <span className="slip" aria-hidden="true">
        <span className="slip-line w70" /><span className="slip-line w45" />
        <span className="slip-amount">{hidden ? "••••" : "฿ 6,000"}</span>
        <span className="slip-line w60" /><span className="slip-amount small">{hidden ? "••••" : "K 852,000"}</span>
      </span>
      <span className="shutter"><Icon name="camera" /><span>{reading ? d.captureReading : d.captureTakePhoto}</span></span>
      <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={reading} onChange={read} />
    </label>
    <p className="capture-status" role="status">
      {problem && <span className="capture-problem"><Icon name="alert" />{problem === "too_large" ? d.captureTooLarge : d.captureWrongType}</span>}
    </p>
    <div className="capture-actions">
      <Link className="button quiet" href="/confirm?mode=manual" aria-disabled={reading}
        onClick={event => { if (reading) event.preventDefault(); }}><Icon name="book" /><span>{d.captureManual}</span></Link>
      <label className="button quiet file-button"><Icon name="photo" /><span>{d.captureChoosePhoto}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={reading} onChange={read} />
      </label>
      <Link className="button quiet" href="/calculator"><Icon name="money" /><span>{d.calculatorTitle}</span></Link>
      <Link className="text-link" href="/confirm" onClick={() => takeExtractResult()}>{d.captureUseSample}</Link>
    </div>
    <p className="privacy-note"><Icon name="shield" /><span>{d.capturePrivacy}</span></p>
  </>;
}
