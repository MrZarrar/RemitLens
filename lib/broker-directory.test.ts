import { beforeEach, expect, it, vi } from "vitest";
import { loadBrokerDirectory } from "./broker-directory";
import { getServerSupabase } from "./supabase/server";

vi.mock("./supabase/server", () => ({ getServerSupabase: vi.fn() }));
const range = vi.fn();
const from = vi.fn<(table: string) => unknown>(() => ({ select: () => ({ order: () => ({ abortSignal: () => ({ range }) }) }) }));
const sample = { key: "sample-public", label: "SAMPLE Public", is_sample: true };

beforeEach(() => {
  range.mockReset();
  from.mockClear();
  vi.mocked(getServerSupabase).mockReturnValue({ from } as unknown as ReturnType<typeof getServerSupabase>);
});

it("reuses the public catalogue and retrieves all pages without a nickname query", async () => {
  const second = { key: "sample-second", label: "SAMPLE Second", is_sample: false };
  range.mockResolvedValueOnce({ data: [sample], count: 2 }).mockResolvedValueOnce({ data: [second], count: 2 });
  expect(await loadBrokerDirectory()).toEqual({ source: "cloud", brokers: [sample, second] });
  expect(from.mock.calls).toEqual([["community_brokers"], ["community_brokers"]]);
  expect(range).toHaveBeenNthCalledWith(2, 1, 1000);
});

it("keeps a successful empty catalogue empty", async () => {
  range.mockResolvedValue({ data: [], count: 0 });
  expect(await loadBrokerDirectory()).toEqual({ source: "cloud", brokers: [] });
});

it.each(["error", "throw", "partial", "duplicate", "malformed"])("uses marked samples on %s", async failure => {
  if (failure === "error") range.mockResolvedValue({ data: null, error: {} });
  if (failure === "throw") range.mockRejectedValue(new Error("SAMPLE offline"));
  if (failure === "partial") range.mockResolvedValueOnce({ data: [sample], count: 2 }).mockResolvedValue({ data: [], count: 2 });
  if (failure === "duplicate") range.mockResolvedValue({ data: [sample], count: 2 });
  if (failure === "malformed") range.mockResolvedValue({ data: [{ key: sample.key }], count: 1 });
  const directory = await loadBrokerDirectory();
  expect(directory.source).toBe("sample");
  expect(directory.brokers).toHaveLength(5);
  expect(directory.brokers.every(b => b.is_sample)).toBe(true);
});
