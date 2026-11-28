import { expect, it } from "vitest";
import { rankBrokers } from "./community-ranking";
import type { CommunityBroker } from "./community";

function broker(key: string, positive: number, negative: number, medianRate: number | null,
  options: { notes?: number; offline?: boolean; workers?: number } = {}): CommunityBroker {
  return {
    key, label: key, medianRate, workers: options.workers ?? 5, reports: 8,
    isSample: false, firstDate: null, lastDate: null,
    reviews: options.offline ? null : { positive, negative, total: positive + negative + (options.notes ?? 0), issues: 0 },
  };
}

it("ranks 8/10 above 2/2 with comparable rates and ignores note-only volume", () => {
  const strong = broker("a", 8, 2, 142);
  const few = broker("b", 2, 0, 143, { notes: 40 });
  expect(rankBrokers([few, strong], "cloud").map(b => [b.key, b.rank])).toEqual([["a", 1], ["b", 2]]);
});

it("uses visible rates within a Wilson band, then confidence, volume and a stable key", () => {
  const a = broker("a", 8, 2, 140);
  const b = broker("b", 7, 2, 148);
  const c = broker("c", 8, 2, 250, { workers: 4 });
  const d = broker("d", 8, 2, 140);
  expect(rankBrokers([d, c, a, b], "cloud").map(row => row.key)).toEqual(["b", "a", "d", "c"]);
  expect(rankBrokers([d, c, a, b], "sample").map(row => row.key)).toEqual(["a", "c", "d", "b"]);
});

it("assigns no rank to unreviewed, negative-only, note-only or unavailable feedback", () => {
  const rows = [
    broker("adverse", 0, 10, 250), broker("none", 0, 0, 135), broker("note", 0, 0, 136, { notes: 2 }),
    broker("offline", 0, 0, null, { offline: true }), broker("positive", 1, 0, null),
  ];
  expect(rankBrokers(rows, "cloud").map(b => [b.key, b.rank])).toEqual([
    ["positive", 1], ["adverse", null], ["none", null], ["note", null], ["offline", null],
  ]);
});
