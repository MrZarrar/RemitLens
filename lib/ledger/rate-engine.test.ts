import { describe, expect, it } from "vitest";
import {
  deliveryGapKyat, differenceKyat, differencePercent, feeKyat, mandatoryPortionScenario, passbookTotals,
  pickBenchmark, rateGot, totalDifferenceKyat, totalDifferencePercent, type Rate,
} from "./calc";

// The worked examples in docs/data-model.md.
const border = 100000 / 680; // "680 THB per 100,000 MMK"

describe("fee, total difference and delivery gap", () => {
  it("matches the worked example with a 50 baht fee", () => {
    expect(rateGot(556000, 4000)).toBe(139);
    expect(differenceKyat(4000, border, 556000)).toBeCloseTo(32235.29, 2);
    expect(differencePercent(4000, border, 556000)).toBeCloseTo(5.48, 2);
    expect(feeKyat(50, border)).toBeCloseTo(7352.94, 2);
    expect(totalDifferenceKyat(4000, 50, border, 556000)).toBeCloseTo(39588.24, 2);
    expect(totalDifferencePercent(4000, 50, border, 556000)).toBeCloseTo(6.65, 2);
    expect(deliveryGapKyat(560000, 556000)).toBe(4000);
  });

  it("equals the rate-only difference when there is no fee", () => {
    expect(totalDifferenceKyat(6000, 0, 135, 720000)).toBe(differenceKyat(6000, 135, 720000));
  });

  it("returns null for impossible inputs and unknown amounts", () => {
    expect(totalDifferenceKyat(0, 50, 135, 720000)).toBeNull();
    expect(totalDifferenceKyat(6000, -1, 135, 720000)).toBeNull();
    expect(feeKyat(50, 0)).toBeNull();
    expect(deliveryGapKyat(560000, null)).toBeNull();
  });
});

describe("pickBenchmark", () => {
  const rates: Rate[] = [
    { kind: "border", kyatPerBaht: 140, effectiveOn: "2026-09-01" },
    { kind: "border", kyatPerBaht: 147.06, effectiveOn: "2026-11-05" },
    { kind: "bank_worker", kyatPerBaht: 132, effectiveOn: "2026-11-17" },
  ];

  it("takes the latest rate on or before the transfer", () => {
    expect(pickBenchmark(rates, "border", "2026-11-20")).toEqual({ rate: rates[1], older: false });
    expect(pickBenchmark(rates, "border", "2026-11-05")?.rate).toBe(rates[1]);
  });

  it("flags a benchmark more than 31 days old", () => {
    expect(pickBenchmark(rates, "border", "2026-10-15")).toEqual({ rate: rates[0], older: true });
  });

  it("uses a rate up to 7 days after the transfer only when none is earlier", () => {
    expect(pickBenchmark(rates, "bank_worker", "2026-11-12")?.rate).toBe(rates[2]);
    expect(pickBenchmark(rates, "bank_worker", "2026-11-09")).toBeNull();
  });
});

describe("passbookTotals", () => {
  const rates: Rate[] = [{ kind: "border", kyatPerBaht: 135, effectiveOn: "2026-11-01" }];

  it("adds each entry against its own benchmark and keeps promised amounts apart", () => {
    const totals = passbookTotals([
      { date: "2026-11-10", bahtPaid: 6000, fee: 0, kyatPromised: null, kyatReceived: 720000 },
      { date: "2026-11-12", bahtPaid: 4000, fee: 50, kyatPromised: 560000, kyatReceived: null },
    ], rates);
    expect(totals).toEqual({
      bahtSent: 10000, feesBaht: 50, kyatReceived: 720000, kyatPromisedPending: 560000,
      rateDifferenceKyat: 70000, totalDifferenceKyat: 76750, entriesWithoutBenchmark: 0, averageRate: 128,
    });
  });

  it("counts entries it cannot compare instead of guessing a benchmark", () => {
    const totals = passbookTotals([{ date: "2026-10-01", bahtPaid: 5000, fee: 0, kyatPromised: 700000, kyatReceived: null }], rates);
    expect(totals.rateDifferenceKyat).toBeNull();
    expect(totals.entriesWithoutBenchmark).toBe(1);
  });
});

describe("mandatoryPortionScenario", () => {
  it("matches the worked 25% example", () => {
    const s = mandatoryPortionScenario({ baht: 6000, officialRate: 125.3, comparisonRate: border });
    expect(s?.portionBaht).toBe(1500);
    expect(s?.kyatAtOfficial).toBeCloseTo(187950, 2);
    expect(s?.kyatAtComparison).toBeCloseTo(220588.24, 2);
    expect(s?.differenceKyat).toBeCloseTo(32638.24, 2);
  });

  it("refuses a share outside 0 to 100%", () => {
    expect(mandatoryPortionScenario({ baht: 6000, share: 1.5, officialRate: 125.3, comparisonRate: 147 })).toBeNull();
  });
});
