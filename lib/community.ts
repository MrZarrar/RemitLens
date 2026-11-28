import { sampleCommunityBrokers } from "./sample-data";
import { getServerSupabase } from "./supabase/server";

export { COMMUNITY_BROKERS } from "./sample-data";
export const MIN_WORKERS = 5;
export type CommunityBroker = {
  key: string; label: string; reports: number; workers: number; medianRate: number | null;
  firstDate: string; lastDate: string;
};

function endOfWeek(monday: string) {
  const date = new Date(monday + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}

export async function loadCommunityRates(): Promise<{
  brokers: CommunityBroker[]; source: "sample" | "cloud"; hasSample: boolean;
}> {
  try {
    const client = getServerSupabase();
    if (!client) throw new Error();
    const { data, error } = await client.rpc("community_rates");
    if (error || !data?.length) throw new Error();
    const brokers = data.map((row: CommunityRow) => ({
      key: row.broker_key, label: row.label, reports: Number(row.reports), workers: Number(row.workers),
      medianRate: row.median_rate === null ? null : Number(row.median_rate),
      firstDate: row.first_week, lastDate: endOfWeek(row.last_week),
    }));
    return { brokers, source: "cloud", hasSample: data.some((row: CommunityRow) => row.has_sample) };
  } catch {
    const brokers = sampleCommunityBrokers.map(b => ({ ...b, medianRate: b.workers >= MIN_WORKERS ? b.medianRate : null }));
    return { brokers, source: "sample", hasSample: true };
  }
}

type CommunityRow = {
  broker_key: string; label: string; reports: number | string; workers: number | string;
  median_rate: number | string | null; first_week: string; last_week: string; has_sample: boolean;
};
