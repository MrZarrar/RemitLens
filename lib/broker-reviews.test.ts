import { beforeEach, expect, it, vi } from "vitest";
import { getSupabase } from "./supabase/client";
import { updateEntry } from "./ledger/store";
import {
  loadBrokerReviews, loadMyBrokerReview, publishBrokerReview, withdrawBrokerReview,
} from "./broker-reviews";

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("./supabase/client", () => ({ getSupabase: vi.fn() }));
const key = "broker-e";
const draft = { payment: "as_agreed", timing: null, fees: null, note: "SAMPLE: Arrived." } as const;
const review = { ...draft, review_id: "review-e" };
const ownedReview = { ...review, revision: "revision-e" };

beforeEach(() => {
  revalidatePath.mockReset();
  vi.mocked(getSupabase).mockReturnValue(null);
});

function client(hasSession: boolean, from = vi.fn()) {
  let session = hasSession ? {} : null;
  const rpc = vi.fn();
  const abortSignal = vi.fn();
  const call = vi.fn((...args: unknown[]) => {
    const response = rpc(...args);
    return Object.assign(Promise.resolve(response), { abortSignal: (signal: AbortSignal) => {
      abortSignal(signal);
      return Promise.resolve(response);
    } });
  });
  const auth = {
    getSession: vi.fn(async () => ({ data: { session } })),
    signInAnonymously: vi.fn(async () => { session = {}; return { error: null }; }),
  };
  vi.mocked(getSupabase).mockReturnValue({ rpc: call, auth, from } as unknown as ReturnType<typeof getSupabase>);
  return { rpc, auth, abortSignal };
}

it("shares one session between a receipt correction and a new broker review", async () => {
  const id = "sample-entry";
  const eq = vi.fn(() => ({ select: () => ({ single: async () => ({ data: { id }, error: null }) }) }));
  const update = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ update }));
  const { auth, rpc } = client(false, from);
  rpc.mockReturnValue({ data: [ownedReview] });

  await expect(Promise.all([
    updateEntry({ id, date: "2026-11-26", broker: "SAMPLE", bahtPaid: 100, fee: 0, kyatPromised: 15000, kyatReceived: 0 }, "cloud"),
    publishBrokerReview(key, draft, true, null),
  ])).resolves.toEqual([undefined, ownedReview]);
  expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  expect(from).toHaveBeenCalledExactlyOnceWith("entries");
  expect(eq).toHaveBeenCalledExactlyOnceWith("id", id);
  expect(update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ kyat_received: 0 }));
});

it("uses the withheld broker key and does not sign in to read", async () => {
  const { auth, rpc, abortSignal } = client(false);
  rpc.mockReturnValue({ data: [] });
  const signal = new AbortController().signal;
  expect(await loadBrokerReviews(key, null, signal)).toEqual({ reviews: [], next: null });
  expect(await loadMyBrokerReview(key, signal)).toBeNull();
  expect(abortSignal).toHaveBeenCalledExactlyOnceWith(signal);
  expect(rpc).toHaveBeenCalledExactlyOnceWith("broker_reviews", { p_broker_key: key, p_after: null });
  expect(auth.signInAnonymously).not.toHaveBeenCalled();
});

it("uses the last displayed review as the next cursor and reads the owner independently", async () => {
  const { rpc, auth } = client(true);
  const rows = Array.from({ length: 21 }, (_, i) => ({ ...review, review_id: `review-${i}` }));
  rpc.mockReturnValueOnce({ data: rows }).mockReturnValueOnce({ data: [ownedReview] });
  const signal = new AbortController().signal;
  expect(await loadBrokerReviews(key, "last-page", signal)).toEqual({ reviews: rows.slice(0, 20), next: "review-19" });
  expect(await loadMyBrokerReview(key, signal)).toEqual(ownedReview);
  expect(rpc.mock.calls).toEqual([
    ["broker_reviews", { p_broker_key: key, p_after: "last-page" }],
    ["my_broker_review", { p_broker_key: key }],
  ]);
  expect(auth.signInAnonymously).not.toHaveBeenCalled();
});

it("requires consent before starting a session and shares a single intentional sign-in", async () => {
  const { auth, rpc } = client(false);
  await expect(publishBrokerReview(key, draft, false, null)).rejects.toMatchObject({ message: "review_consent" });
  expect(auth.signInAnonymously).not.toHaveBeenCalled();
  rpc.mockReturnValue({ data: [ownedReview] });
  expect(await Promise.all([
    publishBrokerReview(key, draft, true, null),
    publishBrokerReview(key, draft, true, null),
  ])).toEqual([ownedReview, ownedReview]);
  expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  expect(rpc).toHaveBeenCalledWith("publish_broker_review", {
    p_broker_key: key, p_publish: true, p_expected_review_id: null, p_expected_revision: null,
    p_payment: draft.payment, p_timing: null, p_fees: null, p_note: draft.note,
  });
});

it("keeps mutation bound to the selected broker and expected review and surfaces database errors", async () => {
  const { rpc, auth } = client(true);
  rpc.mockReturnValueOnce({ data: [{ ...ownedReview, revision: "revision-next" }] }).mockReturnValueOnce({ data: false })
    .mockReturnValueOnce({ error: { message: "review_changed", code: "P0002" } })
    .mockReturnValueOnce({ data: true });
  expect(await publishBrokerReview(key, draft, true, ownedReview)).toEqual({ ...ownedReview, revision: "revision-next" });
  expect(rpc).toHaveBeenCalledWith("publish_broker_review", expect.objectContaining({
    p_broker_key: key, p_expected_review_id: review.review_id, p_expected_revision: ownedReview.revision,
  }));
  await expect(withdrawBrokerReview(key, review.review_id)).rejects.toMatchObject({ message: "review_changed" });
  await expect(publishBrokerReview(key, draft, true, ownedReview)).rejects.toMatchObject({ message: "review_changed" });
  await withdrawBrokerReview(key, review.review_id);
  expect(rpc).toHaveBeenCalledWith("withdraw_broker_review", { p_broker_key: key, p_review_id: review.review_id });
  expect(auth.signInAnonymously).not.toHaveBeenCalled();
});

it("does not create a replacement session for edit or withdrawal after session loss", async () => {
  const { rpc, auth } = client(false);
  await expect(publishBrokerReview(key, draft, true, ownedReview)).rejects.toMatchObject({ message: "review_changed" });
  await expect(withdrawBrokerReview(key, review.review_id)).rejects.toMatchObject({ message: "review_changed" });
  expect(rpc).not.toHaveBeenCalled();
  expect(auth.signInAnonymously).not.toHaveBeenCalled();
});

it("surfaces cloud unavailability without returning fake reviews", async () => {
  const signal = new AbortController().signal;
  await expect(loadBrokerReviews(key, null, signal)).rejects.toMatchObject({ message: "review_unavailable" });
  await expect(publishBrokerReview(key, draft, true, null)).rejects.toMatchObject({ message: "review_unavailable" });
});

it("invalidates Community after publish, edit, and withdrawal, leaving failed mutations alone", async () => {
  const { rpc } = client(true);
  const edited = { ...ownedReview, payment: "different", revision: "revision-edited" };
  rpc.mockReturnValueOnce({ data: [ownedReview] })
    .mockReturnValueOnce({ data: [edited] })
    .mockReturnValueOnce({ error: { message: "review_changed" } })
    .mockReturnValueOnce({ data: false })
    .mockReturnValueOnce({ data: true });
  await publishBrokerReview(key, draft, true, null);
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/community");
  await publishBrokerReview(key, { ...draft, payment: "different" }, true, ownedReview);
  expect(revalidatePath).toHaveBeenCalledTimes(2);
  await expect(publishBrokerReview(key, draft, true, ownedReview)).rejects.toMatchObject({ message: "review_changed" });
  await expect(withdrawBrokerReview(key, review.review_id)).rejects.toMatchObject({ message: "review_changed" });
  expect(revalidatePath).toHaveBeenCalledTimes(2);
  await withdrawBrokerReview(key, review.review_id);
  expect(revalidatePath.mock.calls).toEqual([["/community"], ["/community"], ["/community"]]);
});

it("preserves successful writes when cache invalidation fails", async () => {
  const { rpc } = client(true);
  rpc.mockReturnValueOnce({ data: [ownedReview] }).mockReturnValueOnce({ data: true });
  revalidatePath.mockImplementation(() => { throw new Error("SAMPLE cache unavailable"); });
  await expect(publishBrokerReview(key, draft, true, null)).resolves.toEqual(ownedReview);
  await expect(withdrawBrokerReview(key, review.review_id)).resolves.toBeUndefined();
  expect(revalidatePath).toHaveBeenCalledTimes(2);
});
