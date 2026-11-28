import { describe, expect, it } from "vitest";
import { formatDate, formatDateRange } from "./format";

describe("dates", () => {
  it("formats the same way in English and Burmese on any device", () => {
    expect(formatDate("2026-11-03", "en")).toBe("3 Nov 2026");
    expect(formatDate("2026-11-03", "my")).toBe("2026 နိုဝင်ဘာ 3");
  });

  it("shortens a range inside one month", () => {
    expect(formatDateRange("2026-11-01", "2026-11-21", "en")).toBe("1–21 Nov 2026");
    expect(formatDateRange("2026-11-01", "2026-11-21", "my")).toBe("2026 နိုဝင်ဘာ 1–21");
  });

  it("leaves an unreadable date as it was", () => {
    expect(formatDate("", "en")).toBe("");
  });
});
