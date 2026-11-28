import { z } from "zod";
import { readBrokerCatalogue, readPublicRows } from "./broker-directory";
import { sampleCommunityBrokers } from "./sample-data";
import { getServerSupabase } from "./supabase/server";

export const MIN_WORKERS = 5;
export type ReviewSummary = { total: number; positive: number; negative: number; issues: number };
export type CommunityBroker = {
  key: string; label: string; reports: number | null; workers: number | null; medianRate: number | null;
  firstDate: string | null; lastDate: string | null; isSample: boolean; reviews: ReviewSummary | null;
};

const count = z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).pipe(z.int().nonnegative());
const nonempty = z.string().min(1);
const rateRow = z.object({
  broker_key: nonempty, label: nonempty, reports: count, workers: count,
  median_rate: z.union([z.number(), z.string().regex(/^\d+(\.\d+)?$/).transform(Number)])
    .pipe(z.number().min(50).max(250)).nullable(),
  first_week: z.iso.date(), last_week: z.iso.date(), has_sample: z.boolean(),
}).refine(row => row.workers <= row.reports && row.first_week <= row.last_week);
const reviewRow = z.object({
  broker_key: nonempty, total: count, positive: count, negative: count, issues: count,
}).refine(row => row.positive <= row.total - row.negative && row.issues <= row.negative);

function endOfWeek(monday: string) {
  const date = new Date(monday + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}

async function loadCloudData() {
  try {
    const client = getServerSupabase();
    if (client) {
      return await Promise.all([
        readPublicRows((from, to, signal) => client.rpc("community_rates", {}, { count: "exact" })
          .order("broker_key").abortSignal(signal).range(from, to), rateRow, row => row.broker_key),
        readBrokerCatalogue(client),
        readPublicRows((from, to, signal) => client.rpc("broker_review_summaries", {}, { count: "exact" })
          .order("broker_key").abortSignal(signal).range(from, to), reviewRow, row => row.broker_key),
      ]);
    }
  } catch {
    // A client configuration failure has the same fallback as an unreachable cloud.
  }
  return [null, null, null] as const;
}

export async function loadCommunityRates(): Promise<{
  brokers: CommunityBroker[]; source: "sample" | "cloud"; hasSample: boolean;
}> {
  const [rates, catalogue, summaries] = await loadCloudData();
  const useSampleRates = (rates === null && catalogue?.length !== 0) || (rates?.length === 0 && catalogue === null);
  const liveKeys = new Set([...(catalogue ?? []).map(row => row.key), ...(rates ?? []).map(row => row.broker_key)]);
  const reviewsByKey = new Map(summaries?.map(({ broker_key, total, positive, negative, issues }) =>
    [broker_key, { total, positive, negative, issues }] as const));

  const recent: CommunityBroker[] = useSampleRates
    ? sampleCommunityBrokers.map(b => ({
      ...b, isSample: true, medianRate: b.workers >= MIN_WORKERS ? b.medianRate : null, reviews: null,
    }))
    : (rates ?? []).map(row => ({
      key: row.broker_key, label: row.label, reports: row.reports, workers: row.workers,
      medianRate: row.workers >= MIN_WORKERS ? row.median_rate : null,
      firstDate: row.first_week, lastDate: endOfWeek(row.last_week), isSample: row.has_sample, reviews: null,
    }));

  const byKey = new Map(recent.map(broker => [broker.key, broker]));
  const reportCount = rates === null ? null : 0;
  for (const { key, label, is_sample } of catalogue ?? []) {
    // A registered non-sample broker can share a key with a bundled sample.
    const summary = useSampleRates && !is_sample ? undefined : byKey.get(key);
    byKey.set(key, summary
      ? { ...summary, label, isSample: is_sample || summary.isSample }
      : { key, label, reports: reportCount, workers: reportCount, medianRate: null,
        firstDate: null, lastDate: null, isSample: is_sample, reviews: null });
  }

  const brokers = [...byKey.values()];
  for (const broker of brokers) {
    if (summaries && liveKeys.has(broker.key)) {
      broker.reviews = reviewsByKey.get(broker.key) ?? { total: 0, positive: 0, negative: 0, issues: 0 };
    }
  }
  return { brokers, source: useSampleRates ? "sample" : "cloud", hasSample: brokers.some(b => b.isSample) };
}
