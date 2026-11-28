import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getSupabase } from "@/lib/supabase/client";
import { takeJustSaved } from "@/lib/demo-entries";
import { loadEntries, loadRates, saveEntry, shareRate } from "./store";

vi.mock("@/lib/supabase/client", () => ({ getSupabase: vi.fn() }));
const entry = { date: "2026-11-20", bahtPaid: 100, fee: 2, kyatPromised: null, kyatReceived: 0, broker: "", source: "photo" as const };
beforeEach(() => {
  const memory = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    setItem: (key: string, value: string) => memory.set(key, value),
    getItem: (key: string) => memory.get(key) ?? null,
    removeItem: (key: string) => memory.delete(key),
  });
  vi.mocked(getSupabase).mockReturnValue(null);
});
afterEach(() => vi.unstubAllGlobals());

function fakeClient(session: object | null, insertError = false) {
  const row = { id: "cloud-id", sent_on: entry.date, baht_paid: "100", fee_baht: "2", kyat_promised: null, kyat_received: "0", broker_alias: null, source: "photo" };
  const orderCreated = vi.fn().mockResolvedValue({ data: [row] });
  const orderSent = vi.fn(() => ({ order: orderCreated }));
  const insert = vi.fn(() => ({ select: () => ({ single: async () => insertError ? { error: {} } : { data: { id: row.id } } }) }));
  const entries = { select: () => ({ order: orderSent }), insert };
  const rates = { select: async () => ({ data: [{ kind: "border", kyat_per_baht: "140", effective_on: entry.date,
    quoted_as: "140 MMK per THB", source_name: "Sample", source_url: "https://example.org", date_note: null }] }) };
  const auth = { getSession: async () => ({ data: { session } }), signInAnonymously: vi.fn().mockResolvedValue({ error: null }) };
  const rpc = vi.fn().mockResolvedValue({ error: null });
  const client = { auth, rpc, from: (table: string) => table === "entries" ? entries : rates };
  vi.mocked(getSupabase).mockReturnValue(client as unknown as ReturnType<typeof getSupabase>);
  return { rpc, insert, auth, orderCreated, orderSent };
}

it("saves to this visit and loads the two dated fallback rates without a client", async () => {
  const { id, savedTo } = await saveEntry(entry);
  expect(savedTo).toBe("this-visit");
  expect(takeJustSaved()).toBe(id);
  expect(await loadEntries()).toEqual({ from: "this-visit", entries: [{ ...entry, id }] });
  expect((await loadRates()).map(r => [r.kind, r.effectiveOn])).toEqual([["border", "2026-11-26"], ["bank_worker", "2026-11-28"]]);
});

it.each([true, false])("maps cloud fields and respects existing session (%s)", async present => {
  const { auth, insert, orderSent, orderCreated } = fakeClient(present ? {} : null);
  expect(await saveEntry(entry)).toEqual({ id: "cloud-id", savedTo: "cloud" });
  expect(auth.signInAnonymously).toHaveBeenCalledTimes(present ? 0 : 1);
  expect(insert).toHaveBeenCalledWith({ sent_on: entry.date, baht_paid: 100, fee_baht: 2, kyat_promised: null, kyat_received: 0, broker_alias: null, source: "photo" });
  expect(takeJustSaved()).toBe("cloud-id");
  expect(await loadEntries()).toEqual({ from: "cloud", entries: [{ id: "cloud-id", ...entry }] });
  expect(orderSent).toHaveBeenCalledWith("sent_on", { ascending: false });
  expect(orderCreated).toHaveBeenCalledWith("created_at", { ascending: false });
  expect(await loadRates()).toEqual([{ kind: "border", kyatPerBaht: 140, effectiveOn: entry.date, quotedAs: "140 MMK per THB", sourceName: "Sample", sourceUrl: "https://example.org", dateNote: undefined }]);
});

it("shows the local receipt on arrival when the cloud insert fails", async () => {
  fakeClient({}, true);
  const result = await saveEntry(entry);
  expect(result.savedTo).toBe("this-visit");
  expect(await loadEntries()).toEqual({ from: "this-visit", entries: [{ ...entry, id: result.id }] });
  expect(takeJustSaved()).toBe(result.id);
});

it("shares one anonymous sign-in between concurrent ledger calls", async () => {
  const { auth } = fakeClient(null);
  await Promise.all([loadEntries(), saveEntry(entry)]);
  expect(auth.signInAnonymously).toHaveBeenCalledTimes(1);
});

it("shares by entry id and broker after signing in, and handles RPC failure", async () => {
  const { auth, rpc } = fakeClient(null);
  expect(await shareRate("cloud-id", "broker-a")).toBe(true);
  expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  expect(rpc).toHaveBeenCalledWith("share_rate", { entry_id: "cloud-id", broker_key: "broker-a" });
  rpc.mockResolvedValue({ error: {} });
  expect(await shareRate("cloud-id", "broker-a")).toBe(false);
});
