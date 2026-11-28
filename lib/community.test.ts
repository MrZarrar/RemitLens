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

function mockCloud(rates: object, catalogue: object, summaries: object = { error: {} }) {
  const ratesRange = vi.fn().mockResolvedValue(rates);
  const catalogueRange = vi.fn().mockResolvedValue(catalogue);
  const summariesRange = vi.fn().mockResolvedValue(summaries);
  const rpc = vi.fn((name: string) => ({ order: () => ({ abortSignal: () => ({ range: name === "community_rates" ? ratesRange : summariesRange }) }) }));
  const select = vi.fn(() => ({ order: () => ({ abortSignal: () => ({ range: catalogueRange }) }) }));
  const from = vi.fn(() => ({ select }));
  vi.mocked(getServerSupabase).mockReturnValue({ rpc, from } as unknown as ReturnType<typeof getServerSupabase>);
  return { rpc, from, catalogueRange, summariesRange };
}

it("merges current, withheld and quiet catalogue brokers into one row per key", async () => {
  const { rpc, from } = mockCloud({
    data: [rate, { ...rate, broker_key: withheld.key, median_rate: null, workers: "2", reports: "3", has_sample: true }],
    count: 2,
  }, { data: [current, quiet, withheld], count: 3 });

  expect(await loadCommunityRates()).toEqual({ source: "cloud", hasSample: true, brokers: [
    { key: current.key, label: current.label, reports: 8, workers: 5, medianRate: 145.6,
      firstDate: "2026-11-02", lastDate: "2026-11-29", reviews: null, isSample: false },
    { key: withheld.key, label: withheld.label, reports: 3, workers: 2, medianRate: null,
      firstDate: "2026-11-02", lastDate: "2026-11-29", reviews: null, isSample: true },
    { key: quiet.key, label: quiet.label, reports: 0, workers: 0, medianRate: null,
      firstDate: null, lastDate: null, reviews: null, isSample: false },
  ] });
  expect(rpc).toHaveBeenCalledWith("community_rates", {}, { count: "exact" });
  expect(from).toHaveBeenCalledWith("community_brokers");
});

it("treats a successful empty rate response as zero reports for every registered broker", async () => {
  const { catalogueRange } = mockCloud({ data: [], count: 0 }, { data: [current], count: 2 });
  catalogueRange.mockResolvedValueOnce({ data: [current], count: 2 }).mockResolvedValueOnce({ data: [quiet], count: 2 });

  expect(await loadCommunityRates()).toEqual({ source: "cloud", hasSample: false, brokers: [current, quiet].map(broker => ({
    key: broker.key, label: broker.label, reports: 0, workers: 0, medianRate: null,
    firstDate: null, lastDate: null, reviews: null, isSample: false,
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
    firstDate: null, lastDate: null, reviews: null, isSample: false,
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

it("reads all summary pages directly and marks absent registered reviews as zero", async () => {
  const summary = { broker_key: current.key, total: "29", positive: "24", negative: "2", issues: "1" };
  const { rpc, summariesRange } = mockCloud({ data: [rate], count: 1 },
    { data: [current, quiet], count: 2 }, {});
  summariesRange.mockResolvedValueOnce({ data: [summary], count: 2 })
    .mockResolvedValueOnce({ data: [{ ...summary, broker_key: "sample-no-longer-listed" }], count: 2 });
  expect((await loadCommunityRates()).brokers).toMatchObject([
    { key: current.key, reviews: { total: 29, positive: 24, negative: 2, issues: 1 } },
    { key: quiet.key, reviews: { total: 0, positive: 0, negative: 0, issues: 0 } },
  ]);
  expect(rpc).toHaveBeenCalledWith("broker_review_summaries", {}, { count: "exact" });
  expect(summariesRange).toHaveBeenNthCalledWith(2, 1, 1000);
});

it("preserves published feedback when rates fail and does not fabricate sample reviews", async () => {
  mockCloud({ error: {} }, { data: [current, quiet], count: 2 }, {
    data: [{ broker_key: current.key, total: 3, positive: 1, negative: 1, issues: 1 }], count: 1,
  });
  const { brokers, source } = await loadCommunityRates();
  expect(source).toBe("sample");
  expect(brokers.find(b => b.key === current.key)).toMatchObject({ medianRate: null, reviews: { total: 3, issues: 1 } });
  expect(brokers.find(b => b.key === quiet.key)?.reviews?.total).toBe(0);
  expect(brokers.find(b => b.key === "broker-a")?.reviews).toBeNull();
});

it.each([
  { error: {} },
  { data: [{ broker_key: current.key, total: "7", positive: "0", negative: "1", issues: "2" }], count: 1 },
  { data: [{ broker_key: current.key, total: "", positive: 0, negative: 0, issues: 0 }], count: 1 },
])("keeps successful rates and unknown review counts on failed/malformed summaries", async summary => {
  mockCloud({ data: [rate], count: 1 }, { data: [current], count: 1 }, summary);
  expect((await loadCommunityRates()).brokers).toMatchObject([{ key: current.key, medianRate: 145.6, reviews: null }]);
});

it("distinguishes a successfully empty directory and summary from failed rates", async () => {
  mockCloud({ error: {} }, { data: [], count: 0 }, { data: [], count: 0 });
  expect((await loadCommunityRates()).brokers).toEqual([]);
});
