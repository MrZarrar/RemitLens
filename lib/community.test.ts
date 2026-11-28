import { expect, it, vi } from "vitest";
import { getServerSupabase } from "./supabase/server";
import { loadCommunityRates } from "./community";

vi.mock("./supabase/server", () => ({ getServerSupabase: vi.fn() }));

const current = { key: "sample-current", label: "SAMPLE Current", is_sample: false };
const quiet = { key: "sample-quiet", label: "SAMPLE Quiet", is_sample: false };
const withheld = { key: "sample-withheld", label: "SAMPLE Withheld", is_sample: false };
const rate = {
  broker_key: current.key, label: "SAMPLE Former label", reports: "8", workers: "5",
  median_rate: "145.6", first_week: "2026-11-02", last_week: "2026-11-23", has_sample: false,
};

function mockCloud(rates: object, catalogue: object) {
  const ratesRange = vi.fn().mockResolvedValue(rates);
  const catalogueRange = vi.fn().mockResolvedValue(catalogue);
  const rpc = vi.fn(() => ({ order: () => ({ range: ratesRange }) }));
  const select = vi.fn(() => ({ order: () => ({ range: catalogueRange }) }));
  const from = vi.fn(() => ({ select }));
  vi.mocked(getServerSupabase).mockReturnValue({ rpc, from } as unknown as ReturnType<typeof getServerSupabase>);
  return { rpc, from, catalogueRange };
}

it("merges current, withheld and quiet catalogue brokers into one row per key", async () => {
  const { rpc, from } = mockCloud({
    data: [rate, { ...rate, broker_key: withheld.key, median_rate: null, workers: "2", reports: "3", has_sample: true }],
    count: 2,
  }, { data: [current, quiet, withheld], count: 3 });

  expect(await loadCommunityRates()).toEqual({ source: "cloud", hasSample: true, brokers: [
    { key: current.key, label: current.label, reports: 8, workers: 5, medianRate: 145.6,
      firstDate: "2026-11-02", lastDate: "2026-11-29", isSample: false },
    { key: withheld.key, label: withheld.label, reports: 3, workers: 2, medianRate: null,
      firstDate: "2026-11-02", lastDate: "2026-11-29", isSample: true },
    { key: quiet.key, label: quiet.label, reports: 0, workers: 0, medianRate: null,
      firstDate: null, lastDate: null, isSample: false },
  ] });
  expect(rpc).toHaveBeenCalledWith("community_rates", {}, { count: "exact" });
  expect(from).toHaveBeenCalledWith("community_brokers");
});

it("treats a successful empty rate response as zero reports for every registered broker", async () => {
  const { catalogueRange } = mockCloud({ data: [], count: 0 }, { data: [current], count: 2 });
  catalogueRange.mockResolvedValueOnce({ data: [current], count: 2 }).mockResolvedValueOnce({ data: [quiet], count: 2 });

  expect(await loadCommunityRates()).toEqual({ source: "cloud", hasSample: false, brokers: [current, quiet].map(broker => ({
    key: broker.key, label: broker.label, reports: 0, workers: 0, medianRate: null,
    firstDate: null, lastDate: null, isSample: false,
  })) });
  expect(catalogueRange).toHaveBeenNthCalledWith(2, 1, expect.any(Number));
});

it("keeps successful rates when the catalogue is unavailable", async () => {
  mockCloud({ data: [rate], count: 1 }, { error: {} });
  const { source, brokers } = await loadCommunityRates();
  expect(source).toBe("cloud");
  expect(brokers).toMatchObject([{ key: current.key, label: rate.label, reports: 8, medianRate: 145.6 }]);
});

it("shows sample rates when the catalogue is unavailable and the rate list is empty", async () => {
  mockCloud({ data: [], count: 0 }, { error: {} });
  expect(await loadCommunityRates()).toMatchObject({ source: "sample", hasSample: true });
});

it("keeps the sample fallback and preserves registered links with unknown counts on rate failure", async () => {
  const registered = { ...quiet, key: "broker-a" };
  mockCloud({ error: {} }, { data: [registered, current], count: 2 });
  const { source, hasSample, brokers } = await loadCommunityRates();
  expect(source).toBe("sample");
  expect(hasSample).toBe(true);
  expect(brokers.filter(broker => broker.key === registered.key)).toEqual([{
    key: registered.key, label: registered.label, reports: null, workers: null, medianRate: null,
    firstDate: null, lastDate: null, isSample: false,
  }]);
  expect(brokers.find(broker => broker.key === current.key)).toMatchObject({ reports: null });
  expect(brokers.find(broker => broker.key === "broker-b")).toMatchObject({ medianRate: 144.8, isSample: true });
});

it.each([true, false])("falls back to thresholded sample rates when the cloud is unavailable (%s)", configured => {
  if (configured) mockCloud({ error: {} }, { error: {} });
  else vi.mocked(getServerSupabase).mockReturnValue(null);
  return expect(loadCommunityRates()).resolves.toEqual({
    source: "sample", hasSample: true,
    brokers: expect.arrayContaining([
      expect.objectContaining({ key: "broker-a", medianRate: 146.2, isSample: true }),
      expect.objectContaining({ key: "broker-e", medianRate: null, reports: 4, isSample: true }),
    ]),
  });
});
