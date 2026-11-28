"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  loadBrokerReviews, loadMyBrokerReview, publishBrokerReview, withdrawBrokerReview, REVIEW_NOTE_LIMIT,
  type BrokerReview, type OwnBrokerReview, type ReviewDraft, type ReviewPage,
} from "@/lib/broker-reviews";
import type { Dictionary } from "@/lib/i18n/server";
import { isCloudConfigured } from "@/lib/supabase/client";
import styles from "./reviews.module.css";

const fields = {
  payment: { label: "reviewPayment", options: { as_agreed: "reviewPaidAgreed", different: "reviewPaidDifferent" } },
  timing: { label: "reviewTiming", options: { on_time: "reviewOnTime", late: "reviewLate", not_arrived: "reviewNotArrived" } },
  fees: { label: "reviewFees", options: { clear: "reviewFeeClear", unclear: "reviewFeeUnclear", unexpected: "reviewFeeUnexpected" } },
} as const satisfies {
  [Field in Exclude<keyof ReviewDraft, "note">]: {
    label: keyof Dictionary;
    options: Record<NonNullable<ReviewDraft[Field]>, keyof Dictionary>;
  };
};
const guidedFields = ["payment", "timing", "fees"] as const;
const emptyDraft: ReviewDraft = { payment: null, timing: null, fees: null, note: null };

const validationMessages: ReadonlyMap<string, keyof Dictionary> = new Map([
  ["review_consent", "reviewConsentNeeded"],
  ["review_empty", "reviewMeaningful"],
  ["review_length", "reviewTooLong"],
  ["review_contact", "reviewContact"],
  ["review_characters", "reviewCharacters"],
  ["review_changed", "reviewChanged"],
  ["review_choices", "reviewInvalidChoice"],
  ["review_broker", "reviewCloudUnavailable"],
]);

function mutationError(error: unknown, fallback: keyof Dictionary): keyof Dictionary {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return validationMessages.get(error.message) ?? fallback;
  }
  return fallback;
}

function ReviewContent({ review, d }: { review: BrokerReview; d: Dictionary }) {
  const choices = guidedFields.flatMap(field => {
    const choice = review[field];
    const labels: Readonly<Record<string, keyof Dictionary>> = fields[field].options;
    return choice ? [d[labels[choice]]] : [];
  });
  return <>
    {choices.length > 0 && <ul className={styles.choices}>
      {choices.map(choice => <li key={choice}>{choice}</li>)}
    </ul>}
    {review.note && <p className={styles.note} dir="auto">{review.note}</p>}
  </>;
}

export function BrokerReviews({ broker, label, d }: { broker: string; label: string; d: Dictionary }) {
  const configured = isCloudConfigured();
  const [page, setPage] = useState<ReviewPage | null>(null);
  const [own, setOwn] = useState<OwnBrokerReview | null | undefined>(undefined);
  const [listError, setListError] = useState(false);
  const [ownError, setOwnError] = useState(false);
  const [draft, setDraft] = useState<ReviewDraft | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<"more" | "publish" | "withdraw" | "owner" | null>(null);
  const [status, setStatus] = useState<keyof Dictionary | null>(null);
  const [error, setError] = useState<keyof Dictionary | null>(null);
  const operation = useRef(false);
  const readSignal = useRef<AbortSignal | null>(null);
  const focusNext = useRef<string | null>(null);
  const withdrawnIds = useRef(new Set<string>());

  const readList = useCallback(async (signal: AbortSignal) => {
    try {
      const result = await loadBrokerReviews(broker, null, signal);
      if (!signal.aborted) {
        setPage({ ...result, reviews: result.reviews.filter(review => !withdrawnIds.current.has(review.review_id)) });
      }
    } catch {
      if (!signal.aborted) setListError(true);
    }
  }, [broker]);

  useEffect(() => {
    if (!configured) return;
    const controller = new AbortController();
    const { signal } = controller;
    readSignal.current = signal;
    void readList(signal);
    void loadMyBrokerReview(broker, signal).then(
      result => { if (!signal.aborted) setOwn(result); },
      () => { if (!signal.aborted) setOwnError(true); },
    );
    return () => controller.abort();
  }, [broker, configured, readList]);

  useEffect(() => {
    if (!focusNext.current) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  function reloadList() {
    const signal = readSignal.current;
    if (!signal) return;
    setListError(false);
    void readList(signal);
  }

  function forgetPublicReview(id: string) {
    // A public read started before withdrawal can still return the removed row.
    withdrawnIds.current.add(id);
    setPage(previous => previous && {
      ...previous, reviews: previous.reviews.filter(review => review.review_id !== id),
    });
  }

  async function reloadOwn() {
    const signal = readSignal.current;
    if (!signal || operation.current) return;
    operation.current = true;
    setBusy("owner");
    try {
      const result = await loadMyBrokerReview(broker, signal);
      if (signal.aborted) return;
      if (own && own.review_id !== result?.review_id) forgetPublicReview(own.review_id);
      setOwn(result);
      setOwnError(false);
      closeEditor();
    } catch {
      if (!signal.aborted) setOwnError(true);
    } finally {
      operation.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }

  function startEditing() {
    focusNext.current = "review-editor";
    setDraft(own ? { payment: own.payment, timing: own.timing, fees: own.fees, note: own.note } : emptyDraft);
    setConsent(false);
    setError(null);
    setStatus(null);
  }

  function closeEditor() {
    focusNext.current = "review-write";
    setDraft(null);
    setError(null);
  }

  async function more() {
    const signal = readSignal.current;
    const next = page?.next;
    if (!signal || !next || operation.current) return;
    operation.current = true;
    setBusy("more");
    setError(null);
    setStatus(null);
    try {
      const result = await loadBrokerReviews(broker, next, signal);
      if (signal.aborted) return;
      const reviews = result.reviews.filter(review => !withdrawnIds.current.has(review.review_id));
      const first = reviews.find(review => review.review_id !== own?.review_id);
      if (first) focusNext.current = `review-${first.review_id}`;
      setPage({ reviews: [...page.reviews, ...reviews], next: result.next });
    } catch {
      if (!signal.aborted) setError("reviewMoreError");
    } finally {
      operation.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }

  async function mutate(action: { type: "publish"; draft: ReviewDraft } | { type: "withdraw" }) {
    const signal = readSignal.current;
    if (!signal || operation.current) return;
    operation.current = true;
    setBusy(action.type);
    setError(null);
    setStatus(null);
    try {
      if (action.type === "publish") {
        const saved = await publishBrokerReview(broker, action.draft, consent, own ?? null);
        if (signal.aborted) return;
        closeEditor();
        setOwn(saved);
        setStatus(own ? "reviewUpdated" : "reviewPublished");
      } else if (own) {
        await withdrawBrokerReview(broker, own.review_id);
        if (signal.aborted) return;
        forgetPublicReview(own.review_id);
        focusNext.current = "review-write";
        setOwn(null);
        setStatus("reviewWithdrawn");
      }
    } catch (failure) {
      if (!signal.aborted) setError(mutationError(failure, action.type === "publish" ? "reviewSaveError" : "reviewWithdrawError"));
    } finally {
      operation.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }

  const others = page?.reviews.filter(review => review.review_id !== own?.review_id) ?? [];
  const count = [...(draft?.note ?? "")].length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || operation.current || error === "reviewChanged") return;
    if (count > REVIEW_NOTE_LIMIT) {
      setError("reviewTooLong");
      return;
    }
    void mutate({ type: "publish", draft });
  }

  if (!configured) return <p className="muted">{d.reviewCloudUnavailable}</p>;

  return <div className={styles.stack}>
    <div className={styles.status} role="status">
      {busy === "publish" ? d.reviewSaving
        : busy === "withdraw" ? d.reviewWithdrawing
        : busy === "more" || busy === "owner" ? d.reviewLoading
        : status ? d[status] : null}
    </div>
    {ownError && <div className={styles.stack}>
      <p role="alert" className="muted">{d.reviewOwnError}</p>
      <button type="button" className="button secondary" disabled={busy !== null} onClick={() => void reloadOwn()}>
        {d.reviewRetry}
      </button>
    </div>}
    {own !== undefined && (draft ? <form className={styles.card} onSubmit={submit} aria-labelledby="review-editor">
      <h2 id="review-editor" className={styles.heading} tabIndex={-1}>{d.reviewYourTitle} · {label}</h2>
      <fieldset className={styles.stack} disabled={busy !== null}>
        <p id="review-firsthand" className="muted small">{d.reviewFirsthand}</p>
        {guidedFields.map(field => <label className={styles.field} key={field}>
          {d[fields[field].label]}
          <select value={draft[field] ?? ""} onChange={event => {
            const value = event.currentTarget.value || null;
            setDraft({ ...draft, [field]: value });
          }}>
            <option value="">{d.reviewSkip}</option>
            {Object.entries(fields[field].options).map(([value, key]) => <option key={value} value={value}>{d[key]}</option>)}
          </select>
        </label>)}
        <label className={styles.field}>
          {d.reviewNote}
          <textarea rows={3} value={draft.note ?? ""} dir="auto" aria-invalid={count > REVIEW_NOTE_LIMIT}
            aria-describedby="review-length review-privacy"
            onChange={event => setDraft({ ...draft, note: event.currentTarget.value })} />
        </label>
        <p id="review-length" className="muted small">{count} / {REVIEW_NOTE_LIMIT} {d.reviewCharactersLabel}</p>
        <p id="review-privacy" className="muted small">{d.reviewPrivacy}</p>
        <label className={styles.consent}>
          <input type="checkbox" checked={consent} aria-describedby="review-privacy review-firsthand"
            onChange={event => setConsent(event.currentTarget.checked)} />
          {d.reviewConsent}
        </label>
        {error && error !== "reviewMoreError" && <p className={styles.error} role="alert">{d[error]}</p>}
        <button type="submit" className="button primary" disabled={error === "reviewChanged"}>
          {own ? d.reviewUpdate : d.reviewPublish}
        </button>
        <button type="button" className="button quiet" onClick={closeEditor}>{d.reviewCancel}</button>
        {error === "reviewChanged" && !ownError && <button type="button" className="button quiet"
          onClick={() => void reloadOwn()}>{d.reviewRetry}</button>}
      </fieldset>
    </form> : <section className={own ? styles.card : styles.stack} aria-label={d.reviewYourTitle}>
      {own && <>
        <h2 className={styles.heading}>{d.reviewYourTitle}</h2>
        <ReviewContent review={own} d={d} />
      </>}
      <button id="review-write" type="button" className="button secondary" disabled={busy !== null} onClick={startEditing}>
        {own ? d.reviewEdit : d.reviewWrite}
      </button>
      {own && <button type="button" className="button quiet" disabled={busy !== null}
        onClick={() => void mutate({ type: "withdraw" })}>{d.reviewWithdraw}</button>}
      {error && error !== "reviewMoreError" && <p className={styles.error} role="alert">{d[error]}</p>}
      {error === "reviewChanged" && !ownError && <button type="button" className="button quiet" disabled={busy !== null}
        onClick={() => void reloadOwn()}>{d.reviewRetry}</button>}
    </section>)}
    <section className={styles.stack} aria-label={d.reviewTitle}>
      {listError && <>
        <p role="alert" className="muted">{d.reviewLoadError}</p>
        <button type="button" className="button secondary" onClick={reloadList}>{d.reviewRetry}</button>
      </>}
      {page && <>
        {others.length === 0 && !page.next && <p className="muted">{own ? d.reviewNoOthers : d.reviewEmpty}</p>}
        {others.length > 0 && <ol className={`ledger ${styles.list}`}>
          {others.map(review => <li key={review.review_id} id={`review-${review.review_id}`} tabIndex={-1}>
            <ReviewContent review={review} d={d} />
          </li>)}
        </ol>}
        {error === "reviewMoreError" && <p className={styles.error} role="alert">{d[error]}</p>}
        {page.next && <button type="button" className="button quiet" disabled={busy !== null || draft !== null}
          onClick={() => void more()}>{d.reviewMore}</button>}
      </>}
      {((!page && !listError) || (page && own === undefined && !ownError)) &&
        <p className="muted" role="status">{d.reviewLoading}</p>}
    </section>
  </div>;
}
