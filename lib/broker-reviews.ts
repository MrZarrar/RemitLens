import { revalidateCommunityReviews } from "@/app/community/review-actions";
import { getSupabase } from "./supabase/client";
import { ensureSession, getSession } from "./supabase/session";

export const REVIEW_NOTE_LIMIT = 300;
const PAGE_SIZE = 20;

export type ReviewDraft = {
  payment: "as_agreed" | "different" | null;
  timing: "on_time" | "late" | "not_arrived" | null;
  fees: "clear" | "unclear" | "unexpected" | null;
  note: string | null;
};
export type BrokerReview = ReviewDraft & { review_id: string };
export type OwnBrokerReview = BrokerReview & { revision: string };
export type ReviewPage = { reviews: BrokerReview[]; next: string | null };

function reviewClient() {
  const client = getSupabase();
  if (!client) throw new Error("review_unavailable");
  return client;
}

export async function loadBrokerReviews(broker: string, after: string | null, signal: AbortSignal): Promise<ReviewPage> {
  const { data, error } = await reviewClient().rpc("broker_reviews", {
    p_broker_key: broker, p_after: after,
  }).abortSignal(signal);
  if (error) throw error;
  const rows = data as BrokerReview[];
  const reviews = rows.slice(0, PAGE_SIZE);
  return { reviews, next: rows.length > PAGE_SIZE ? reviews[PAGE_SIZE - 1].review_id : null };
}

export async function loadMyBrokerReview(broker: string, signal: AbortSignal): Promise<OwnBrokerReview | null> {
  const client = reviewClient();
  if (!await getSession(client)) return null;
  signal.throwIfAborted();
  const { data, error } = await client.rpc("my_broker_review", { p_broker_key: broker }).abortSignal(signal);
  if (error) throw error;
  return (data as OwnBrokerReview[])[0] ?? null;
}

async function refreshCommunity() {
  // A refresh failure must not turn a committed write into a failed review.
  await revalidateCommunityReviews().catch(() => {});
}

export async function publishBrokerReview(
  broker: string, draft: ReviewDraft, consent: boolean, expected: Pick<OwnBrokerReview, "review_id" | "revision"> | null,
) {
  if (!consent) throw new Error("review_consent");
  const client = reviewClient();
  if (expected === null) {
    await ensureSession(client);
  } else if (!await getSession(client)) {
    throw new Error("review_changed");
  }
  const { data, error } = await client.rpc("publish_broker_review", {
    p_broker_key: broker, p_publish: consent,
    p_expected_review_id: expected?.review_id ?? null, p_expected_revision: expected?.revision ?? null,
    p_payment: draft.payment, p_timing: draft.timing, p_fees: draft.fees, p_note: draft.note,
  });
  if (error) throw error;
  const review = (data as OwnBrokerReview[] | null)?.[0];
  if (!review) throw new Error("review_unavailable");
  await refreshCommunity();
  return review;
}

export async function withdrawBrokerReview(broker: string, id: string) {
  const client = reviewClient();
  if (!await getSession(client)) throw new Error("review_changed");
  const { data, error } = await client.rpc("withdraw_broker_review", { p_broker_key: broker, p_review_id: id });
  if (error) throw error;
  if (data !== true) throw new Error("review_changed");
  await refreshCommunity();
}
