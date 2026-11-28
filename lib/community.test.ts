import { expect, it, vi } from "vitest";
import { getServerSupabase } from "./supabase/server";
import { loadCommunityRates } from "./community";

vi.mock("./supabase/server", () => ({ getServerSupabase: vi.fn() }));
function mockRpc(result: object) {
  const rpc = vi.fn().mockResolvedValue(result);
  vi.mocked(getServerSupabase).mockReturnValue({ rpc } as unknown as ReturnType<typeof getServerSupabase>);
  return rpc;
}

it("maps cloud counts, medians and covered dates", async () => {
  const rpc = mockRpc({ data: [{ broker_key: "broker-a", label: "Broker A", reports: "8", workers: "5",
    median_rate: "145.6", first_week: "2026-11-02", last_week: "2026-11-23", has_sample: false }] });
  expect(await loadCommunityRates()).toEqual({ source: "cloud", hasSample: false, brokers: [{
    key: "broker-a", label: "Broker A", reports: 8, workers: 5, medianRate: 145.6,
    firstDate: "2026-11-02", lastDate: "2026-11-29",
  }] });
  expect(rpc).toHaveBeenCalledWith("community_rates");
});

it.each([null, { error: {} }, { data: [] }])("falls back to thresholded sample rates (%j)", async result => {
  if (result) mockRpc(result);
  else vi.mocked(getServerSupabase).mockReturnValue(null);
  const { source, brokers, hasSample } = await loadCommunityRates();
  expect(source).toBe("sample");
  expect(hasSample).toBe(true);
  expect(brokers.map(b => b.medianRate)).toEqual([146.2,144.8,141.5,138.9,null]);
});
