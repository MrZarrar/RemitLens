import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { getSupabase } from "@/lib/supabase/client";
import { saveEntry, loadEntries, updateEntry, deleteEntry } from "./store";
vi.mock("@/lib/supabase/client", () => ({ getSupabase: vi.fn() }));
const entry = { date: "2026-11-26", bahtPaid: 1000, fee: 10, kyatPromised: 150000, kyatReceived: null, broker: "SAMPLE", source: "manual" as const };
beforeEach(() => {
  const memory = new Map<string,string>();
  vi.stubGlobal("sessionStorage", { getItem: (k:string) => memory.get(k) ?? null, setItem: (k:string,v:string) => memory.set(k,v), removeItem: (k:string) => memory.delete(k) });
  vi.mocked(getSupabase).mockReturnValue(null);
});
afterEach(() => vi.unstubAllGlobals());
it("updates receipt, preserves identity, then deletes locally without resurrecting records", async () => {
  const {id} = await saveEntry(entry);
  await updateEntry({...entry,id,kyatReceived:140000}, "this-visit");
  expect((await loadEntries()).entries).toEqual([{...entry,id,kyatReceived:140000}]);
  await deleteEntry(id,"this-visit");
  expect((await loadEntries()).entries).toEqual([]);
  await expect(updateEntry({...entry,id},"this-visit")).rejects.toThrow();
});
it("validates before mutation and exposes storage failures", async () => {
  const {id}=await saveEntry(entry);
  await expect(updateEntry({...entry,id,fee:-1},"this-visit")).rejects.toThrow();
  vi.stubGlobal("sessionStorage", { getItem: () => JSON.stringify([{...entry,id}]), setItem: () => {throw new Error("blocked");} });
  await expect(deleteEntry(id,"this-visit")).rejects.toThrow();
});
it.each(["update","delete"])("cloud %s filters by id and does not silently mutate local data on denial", async action => {
  const {id}=await saveEntry(entry);
  const single=vi.fn().mockResolvedValue({error:{},data:null});
  const eq=vi.fn(()=>({select:()=>({single})}));
  const update=vi.fn(()=>({eq})); const remove=vi.fn(()=>({eq}));
  vi.mocked(getSupabase).mockReturnValue({auth:{getSession:async()=>({data:{session:{}}})},from:()=>({update,delete:remove})} as unknown as ReturnType<typeof getSupabase>);
  const mutate=()=>action==="update" ? updateEntry({...entry,id,kyatReceived:0},"cloud") : deleteEntry(id,"cloud");
  await expect(mutate()).rejects.toThrow();
  expect(eq).toHaveBeenCalledWith("id",id);
  vi.mocked(getSupabase).mockReturnValue(null);
  expect((await loadEntries()).entries).toEqual([{...entry,id}]);
  single.mockResolvedValue({error:null,data:{id}});
  vi.mocked(getSupabase).mockReturnValue({auth:{getSession:async()=>({data:{session:{}}})},from:()=>({update,delete:remove})} as unknown as ReturnType<typeof getSupabase>);
  await expect(mutate()).resolves.toBeUndefined();
});
