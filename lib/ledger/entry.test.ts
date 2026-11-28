import { describe, expect, it } from "vitest";
import { entryStatus, parseEntry, validateEntry } from "./entry";
const entry = { date: "2026-11-26", bahtPaid: 1000, fee: 10, kyatPromised: 150000, kyatReceived: null, broker: "SAMPLE" };
describe("private entry lifecycle", () => {
  it("separates pending, received and received less, including confirmed zero", () => {
    expect(entryStatus(entry)).toBe("awaiting");
    expect(entryStatus({ ...entry, kyatReceived: 0 })).toBe("less");
    expect(entryStatus({ ...entry, kyatReceived: 150000 })).toBe("received");
    expect(entryStatus({ ...entry, kyatReceived: 151000 })).toBe("received");
  });
  it("parses formatted fields without inventing receipt or fees", () => {
    expect(parseEntry({ date: entry.date, bahtPaid: "1,000", fee: "10", kyatPromised: "150,000", kyatReceived: "", broker: "SAMPLE" })).toEqual(entry);
    expect(() => parseEntry({ date: entry.date, bahtPaid: "1000", fee: "", kyatPromised: "150000", kyatReceived: "", broker: "" })).toThrow();
  });
  it.each([
    { bahtPaid: 0 }, { bahtPaid: Infinity }, { fee: -1 }, { fee: NaN }, { fee: 1.001 },
    { kyatPromised: null, kyatReceived: null }, { kyatPromised: 0 }, { kyatReceived: -1 },
    { kyatReceived: 1.5 }, { date: "2026-02-30" }, { date: "wrong" }, { broker: "x".repeat(41) },
  ])("rejects invalid ledger edits %j", patch => expect(() => validateEntry({ ...entry, ...patch })).toThrow());
  it("accepts received zero and no promised amount", () => expect(() => validateEntry({ ...entry, kyatPromised: null, kyatReceived: 0 })).not.toThrow());
});
