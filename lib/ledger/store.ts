import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { addDemoEntry, updateDemoEntry, deleteDemoEntry, markJustSaved, peekJustSaved, readDemoEntries, type Entry } from "@/lib/demo-entries";
import { sampleBenchmarks } from "@/lib/sample-data";
import type { Rate } from "./calc";
import { validateEntry } from "./entry";

export type SavedTo = "cloud" | "this-visit";

const warned = new Set<string>();
function warn(step: string) {
  if (!warned.has(step)) {
    warned.add(step);
    console.warn(`Passbook fallback during ${step}.`);
  }
}

async function authenticate(client: SupabaseClient) {
  const session = await client.auth.getSession();
  if (session.error) throw session.error;
  if (!session.data.session) {
    const signIn = await client.auth.signInAnonymously();
    if (signIn.error) throw signIn.error;
  }
}

// Concurrent reads and saves must use the same anonymous identity.
const pendingSessions = new WeakMap<SupabaseClient, Promise<void>>();
function ensureSession(client: SupabaseClient) {
  const pending = pendingSessions.get(client);
  if (pending) return pending;
  const session = authenticate(client).finally(() => pendingSessions.delete(client));
  pendingSessions.set(client, session);
  return session;
}

export async function saveEntry(entry: Omit<Entry, "id">): Promise<{ id: string; savedTo: SavedTo }> {
  validateEntry(entry);
  let step = "client setup";
  let cloudId: string | undefined;
  try {
    const client = getSupabase();
    if (!client) throw new Error();
    step = "session setup";
    await ensureSession(client);
    step = "entry insert";
    const { data, error } = await client.from("entries").insert({
      sent_on: entry.date, baht_paid: entry.bahtPaid, fee_baht: entry.fee,
      kyat_promised: entry.kyatPromised, kyat_received: entry.kyatReceived,
      broker_alias: entry.broker || null, source: entry.source ?? "manual",
    }).select("id").single();
    if (error) throw error;
    cloudId = data.id;
  } catch {
    warn(step);
  }
  if (cloudId) {
    try { markJustSaved(cloudId); } catch { warn("arrival stamp"); }
    return { id: cloudId, savedTo: "cloud" };
  }
  return { id: addDemoEntry(entry), savedTo: "this-visit" };
}

export async function loadEntries(): Promise<{ entries: Entry[]; from: SavedTo }> {
  let step = "client setup";
  try {
    const client = getSupabase();
    if (!client) throw new Error();
    // A failed insert may be followed by a successful select. Show the receipt just saved locally.
    const recent = peekJustSaved();
    if (recent) {
      const entries = readDemoEntries();
      if (entries.some(entry => entry.id === recent)) return { entries, from: "this-visit" };
    }
    step = "session setup";
    await ensureSession(client);
    step = "entry select";
    const { data, error } = await client.from("entries")
      .select("id, sent_on, baht_paid, fee_baht, kyat_promised, kyat_received, broker_alias, source")
      .order("sent_on", { ascending: false }).order("created_at", { ascending: false });
    if (error) throw error;
    return { from: "cloud", entries: data.map(row => ({
      id: row.id, date: row.sent_on, broker: row.broker_alias ?? "", source: row.source,
      bahtPaid: Number(row.baht_paid), fee: Number(row.fee_baht),
      kyatPromised: row.kyat_promised === null ? null : Number(row.kyat_promised),
      kyatReceived: row.kyat_received === null ? null : Number(row.kyat_received),
    })) };
  } catch {
    warn(step);
    return { entries: readDemoEntries(), from: "this-visit" };
  }
}

export async function loadRates(): Promise<Rate[]> {
  let step = "client setup";
  try {
    const client = getSupabase();
    if (!client) throw new Error();
    step = "rate select";
    const { data, error } = await client.from("rates")
      .select("kind, kyat_per_baht, effective_on, quoted_as, date_note, source_name, source_url");
    if (error) throw error;
    if (!data.length) throw new Error("No rates yet: run npm run db:setup");
    return data.map(row => ({
      kind: row.kind, kyatPerBaht: Number(row.kyat_per_baht), effectiveOn: row.effective_on,
      quotedAs: row.quoted_as, dateNote: row.date_note ?? undefined, sourceName: row.source_name, sourceUrl: row.source_url,
    }));
  } catch {
    warn(step);
    const { border, bankWorker } = sampleBenchmarks;
    return [
      { kind: "border", kyatPerBaht: border.rate, effectiveOn: border.date, sourceName: border.source },
      { kind: "bank_worker", kyatPerBaht: bankWorker.rate, effectiveOn: bankWorker.date, sourceName: bankWorker.source },
    ];
  }
}

export async function shareRate(entryId: string, brokerKey: string): Promise<boolean> {
  try {
    const client = getSupabase();
    if (!client) throw new Error();
    await ensureSession(client);
    const { error } = await client.rpc("share_rate", { entry_id: entryId, broker_key: brokerKey });
    if (error) throw error;
    return true;
  } catch {
    warn("rate sharing");
    return false;
  }
}

// Mutation failures stay visible: never silently edit/delete a cloud entry only locally.
export async function updateEntry(entry: Entry, from: SavedTo): Promise<void> {
  validateEntry(entry);
  if (!entry.id) throw new Error("missing_entry");
  if (from === "this-visit") return updateDemoEntry(entry);
  const client = getSupabase();
  if (!client) throw new Error("storage_unavailable");
  await ensureSession(client);
  const { data, error } = await client.from("entries").update({
    sent_on: entry.date, baht_paid: entry.bahtPaid, fee_baht: entry.fee,
    kyat_promised: entry.kyatPromised, kyat_received: entry.kyatReceived, broker_alias: entry.broker || null,
  }).eq("id", entry.id).select("id").single();
  if (error || data?.id !== entry.id) throw new Error("update_failed");
}

export async function deleteEntry(id: string, from: SavedTo): Promise<void> {
  if (!id) throw new Error("missing_entry");
  if (from === "this-visit") return deleteDemoEntry(id);
  const client = getSupabase();
  if (!client) throw new Error("storage_unavailable");
  await ensureSession(client);
  const { data, error } = await client.from("entries").delete().eq("id", id).select("id").single();
  if (error || data?.id !== id) throw new Error("delete_failed");
}
