import { sampleCommunityBrokers } from "./sample-data";
import { getServerSupabase } from "./supabase/server";

export { COMMUNITY_BROKERS } from "./sample-data";
export const MIN_WORKERS = 5;
export type CommunityBroker = {
  key: string; label: string; reports: number | null; workers: number | null; medianRate: number | null;
  firstDate: string | null; lastDate: string | null; isSample: boolean;
};

type CatalogueRow = { key: string; label: string; is_sample: boolean };
type CommunityRow = {
  broker_key: string; label: string; reports: number | string; workers: number | string;
  median_rate: number | string | null; first_week: string; last_week: string; has_sample: boolean;
};

function endOfWeek(monday: string) {
  const date = new Date(monday + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}

async function readRows<Row>(page: (from: number, to: number) => PromiseLike<{
  data: Row[] | null; error: unknown; count: number | null;
}>): Promise<Row[] | null> {
  const rows: Row[] = [];
  try {
    for (;;) {
      const { data, error, count } = await page(rows.length, rows.length + 999);
      if (error || !data) return null;
      rows.push(...data);
      if (count !== null && rows.length >= count) return rows;
      if (data.length === 0) return count === null ? rows : null;
    }
  } catch {
    return null;
  }
}

async function loadCloudData() {
  try {
    const client = getServerSupabase();
    if (client) {
      return await Promise.all([
        readRows<CommunityRow>((from, to) => client.rpc("community_rates", {}, { count: "exact" })
          .order("broker_key").range(from, to)),
        readRows<CatalogueRow>((from, to) => client.from("community_brokers")
          .select("key, label, is_sample", { count: "exact" }).order("key").range(from, to)),
      ]);
    }
  } catch {
    // A client configuration failure has the same fallback as an unreachable cloud.
  }
  return [null, null] as const;
}

export async function loadCommunityRates(): Promise<{
  brokers: CommunityBroker[]; source: "sample" | "cloud"; hasSample: boolean;
}> {
  const [rates, catalogue] = await loadCloudData();
  const useSampleRates = rates === null || (rates.length === 0 && catalogue === null);
  const recent: CommunityBroker[] = useSampleRates
    ? sampleCommunityBrokers.map(b => ({ ...b, isSample: true, medianRate: b.workers >= MIN_WORKERS ? b.medianRate : null }))
    : rates.map(row => ({
      key: row.broker_key, label: row.label, reports: Number(row.reports), workers: Number(row.workers),
      medianRate: row.median_rate === null ? null : Number(row.median_rate),
      firstDate: row.first_week, lastDate: endOfWeek(row.last_week), isSample: row.has_sample,
    }));

  const byKey = new Map(recent.map(broker => [broker.key, broker]));
  const count = rates === null ? null : 0;
  for (const { key, label, is_sample } of catalogue ?? []) {
    // A built-in fixture can share a key with a registered broker. Only sample brokers can use fixture rates.
    const summary = rates === null && !is_sample ? undefined : byKey.get(key);
    byKey.set(key, summary
      ? { ...summary, label, isSample: is_sample || summary.isSample }
      : { key, label, reports: count, workers: count, medianRate: null, firstDate: null, lastDate: null, isSample: is_sample });
  }

  const brokers = [...byKey.values()];
  return { brokers, source: useSampleRates ? "sample" : "cloud", hasSample: brokers.some(b => b.isSample) };
}
