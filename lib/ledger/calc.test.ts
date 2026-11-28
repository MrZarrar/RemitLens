import { describe, expect, it } from "vitest";
import { differenceKyat, differencePercent, rateGot } from "./calc";

describe("ledger calculations", () => {
  it("compares 6,000 baht and 720,000 kyat with a benchmark of 135", () => {
    expect(rateGot(720000, 6000)).toBe(120);
    expect(differenceKyat(6000, 135, 720000)).toBe(90000);
    expect(differencePercent(6000, 135, 720000)).toBeCloseTo(11.11, 2);
  });

  it("keeps differences negative when more kyat arrived", () => {
    expect(differenceKyat(6000, 135, 900000)).toBe(-90000);
    expect(differencePercent(6000, 135, 900000)).toBeCloseTo(-11.11, 2);
  });

  it.each([0, -1])("returns null for a baht payment of %s", (bahtPaid) => {
    expect(rateGot(720000, bahtPaid)).toBeNull();
    expect(differenceKyat(bahtPaid, 135, 720000)).toBeNull();
    expect(differencePercent(bahtPaid, 135, 720000)).toBeNull();
  });
});
