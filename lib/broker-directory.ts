import { z } from "zod";
import { COMMUNITY_BROKERS } from "./sample-data";
import { getServerSupabase } from "./supabase/server";

const catalogueRow = z.object({ key: z.string().min(1), label: z.string().min(1), is_sample: z.boolean() });
export type BrokerDirectory = { source: "cloud" | "sample"; brokers: z.infer<typeof catalogueRow>[] };
type PublicClient = NonNullable<ReturnType<typeof getServerSupabase>>;

export async function readPublicRows<Row>(
  page: (from: number, to: number, signal: AbortSignal) => PromiseLike<{ data: unknown; error: unknown; count: number | null }>,
  schema: z.ZodType<Row>,
  key: (row: Row) => string,
): Promise<Row[] | null> {
  const rows: Row[] = [];
  const seen = new Set<string>();
  let expected: number | null = null;
  try {
    const signal = AbortSignal.timeout(5_000);
    for (;;) {
      const { data, error, count } = await page(rows.length, rows.length + 999, signal);
      if (error) return null;
      if (count !== null) {
        if (!Number.isSafeInteger(count) || count < 0 || (expected !== null && count !== expected)) return null;
        expected = count;
      }
      const parsed = schema.array().safeParse(data);
      if (!parsed.success) return null;
      for (const row of parsed.data) {
        const id = key(row);
        if (seen.has(id)) return null;
        seen.add(id);
        rows.push(row);
      }
      if (rows.length === expected) return rows;
      if (expected !== null && rows.length > expected) return null;
      if (parsed.data.length === 0) return expected === null ? rows : null;
    }
  } catch {
    return null;
  }
}

export function readBrokerCatalogue(client: PublicClient) {
  return readPublicRows((from, to, signal) => client.from("community_brokers")
    .select("key, label, is_sample", { count: "exact" }).order("key").abortSignal(signal).range(from, to), catalogueRow, row => row.key);
}

export async function loadBrokerDirectory(): Promise<BrokerDirectory> {
  try {
    const client = getServerSupabase();
    const brokers = client && await readBrokerCatalogue(client);
    if (brokers) return { source: "cloud", brokers };
  } catch {
    // Invalid cloud configuration also uses the bundled sample labels.
  }
  return { source: "sample", brokers: COMMUNITY_BROKERS.map(broker => ({ ...broker, is_sample: true })) };
}
