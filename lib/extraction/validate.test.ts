import { describe, expect, it } from "vitest";
import { modelOutputJsonSchema, modelOutputSchema, type ModelOutput } from "./schema";
import { validateModelOutput } from "./validate";

const today = "2026-11-24";
// Synthetic model output; no real receipt data.
function sample(overrides: Partial<ModelOutput> = {}): ModelOutput {
  return {
    status: "ok", documentType: "printed_receipt",
    date: { year: 2026, month: 11, day: 22, calendar: "gregorian" },
    bahtPaid: 6000, fee: 0, feeIncludedInBahtPaid: false,
    kyatPromised: 852000, kyatReceived: null, quote: null,
    confidence: { date: "high", bahtPaid: "high", fee: "high", kyatPromised: "high", kyatReceived: "high", quote: "high" },
    ...overrides,
  };
}

function proposal(overrides: Partial<ModelOutput> = {}, date = today) {
  const result = validateModelOutput(sample(overrides), date);
  if (result.status !== "ok") throw new Error(`Expected ok, got ${result.status}`);
  return result.proposal;
}

describe("extraction validation", () => {
  it("keeps a clean 6,000 baht / 852,000 kyat proposal unchanged", () => {
    expect(proposal()).toEqual({
      date: "2026-11-22", bahtPaid: 6000, fee: 0,
      kyatPromised: 852000, kyatReceived: null,
      confidence: { date: "high", bahtPaid: "high", fee: "high", kyatPromised: "high", kyatReceived: "high" },
    });
  });

  it("rule 1: rejects schema mismatches before considering a refusal", () => {
    const missing = { ...sample() } as Partial<ModelOutput>;
    delete missing.fee;
    for (const raw of [null, missing, { ...sample(), extra: 1 },
      { ...sample(), status: "other" }, { ...sample(), documentType: "other" },
      { ...sample(), date: { ...sample().date, calendar: "other" } },
      { ...sample(), confidence: { ...sample().confidence, date: "medium" } },
      { ...sample(), status: "unreadable", fee: "zero" },
      { ...sample(), date: { ...sample().date, extra: 1 } },
      { ...sample(), quote: { kyat: 100000, baht: 680, extra: 1 } },
      { ...sample(), confidence: { ...sample().confidence, extra: "high" } },
    ]) expect(validateModelOutput(raw, today)).toEqual({ status: "invalid" });
  });

  it.each(["not_a_record", "id_document", "unreadable", "several_transfers"] as const)(
    "rule 2: refuses %s and ignores values", (status) => {
      expect(validateModelOutput(sample({ status }), today)).toEqual({ status: "refused", reason: status });
      expect(validateModelOutput(sample({ status, documentType: null, date: null, bahtPaid: null,
        fee: null, feeIncludedInBahtPaid: null, kyatPromised: null }), today))
        .toEqual({ status: "refused", reason: status });
    },
  );

  it("rule 3: preserves every model low confidence when checks pass", () => {
    const confidence = { date: "low", bahtPaid: "low", fee: "low", kyatPromised: "low", kyatReceived: "low", quote: "low" } as const;
    expect(Object.values(proposal({ confidence }).confidence)).toEqual(Array(5).fill("low"));
  });

  it("rule 4: splits an included fee only when both amounts are present", () => {
    expect(proposal({ bahtPaid: 6050, fee: 50, feeIncludedInBahtPaid: true })).toMatchObject({ bahtPaid: 6000, fee: 50 });
    expect(proposal({ fee: 50 }).bahtPaid).toBe(6000);
    expect(proposal({ fee: null, feeIncludedInBahtPaid: true }).bahtPaid).toBe(6000);
    expect(proposal({ bahtPaid: null, fee: 50, feeIncludedInBahtPaid: true }).bahtPaid).toBeNull();
  });

  it("rule 5: converts 22/11/2569 Thai Buddhist to 2026-11-22", () => {
    expect(proposal({ date: { year: 2569, month: 11, day: 22, calendar: "thai_buddhist" } }))
      .toMatchObject({ date: "2026-11-22", confidence: { date: "high" } });
  });

  it("converts unknown Buddhist-looking years and lowers date confidence", () => {
    expect(proposal({ date: { year: 2569, month: 11, day: 22, calendar: "unknown" } }))
      .toMatchObject({ date: "2026-11-22", confidence: { date: "low" } });
    expect(proposal({ date: { year: 2026, month: 11, day: 22, calendar: "unknown" } }).confidence.date).toBe("high");
  });

  it("reads two-digit years: 66 Thai Buddhist is 2023, 26 Gregorian is 2026", () => {
    // As printed on K PLUS and other Thai banking-app slips: "12 ม.ค. 66".
    expect(proposal({ date: { year: 66, month: 1, day: 12, calendar: "thai_buddhist" } }))
      .toMatchObject({ date: "2023-01-12", confidence: { date: "high" } });
    expect(proposal({ date: { year: 69, month: 11, day: 22, calendar: "thai_buddhist" } }))
      .toMatchObject({ date: "2026-11-22", confidence: { date: "high" } });
    expect(proposal({ date: { year: 26, month: 11, day: 22, calendar: "gregorian" } }))
      .toMatchObject({ date: "2026-11-22", confidence: { date: "high" } });
  });

  it("guesses two-digit years with an unknown calendar and lowers date confidence", () => {
    expect(proposal({ date: { year: 69, month: 11, day: 22, calendar: "unknown" } }))
      .toMatchObject({ date: "2026-11-22", confidence: { date: "low" } });
    expect(proposal({ date: { year: 26, month: 11, day: 22, calendar: "unknown" } }))
      .toMatchObject({ date: "2026-11-22", confidence: { date: "low" } });
    // 2-digit years that land outside the accepted window still fall back to today.
    expect(proposal({ date: { year: 65, month: 12, day: 31, calendar: "thai_buddhist" } }))
      .toMatchObject({ date: today, confidence: { date: "low" } });
    expect(proposal({ date: { year: 70, month: 1, day: 1, calendar: "thai_buddhist" } }))
      .toMatchObject({ date: today, confidence: { date: "low" } });
  });

  it("replaces missing, impossible, old and future dates with today and low", () => {
    for (const date of [null, ...[
      [2026, 2, 30], [2026, 2, 29], [2022, 12, 31], [2026, 11, 26],
      [2026, 0, 22], [2026, 13, 22], [2026, 11, 0], [2026, 11, 22.5],
    ].map(([year, month, day]) => ({ year, month, day, calendar: "gregorian" as const }))]) {
      expect(proposal({ date })).toMatchObject({ date: today, confidence: { date: "low" } });
    }
  });

  it("accepts the earliest date, leap day and tomorrow across a year boundary", () => {
    for (const [year, month, day, expected] of [
      [2023, 1, 1, "2023-01-01"], [2024, 2, 29, "2024-02-29"], [2027, 1, 1, "2027-01-01"],
    ] as const) {
      expect(proposal({ date: { year, month, day, calendar: "gregorian" } }, "2026-12-31"))
        .toMatchObject({ date: expected, confidence: { date: "high" } });
    }
  });

  it("rule 6: empties out-of-range amounts and lowers their confidence", () => {
    for (const field of ["bahtPaid", "fee", "kyatPromised", "kyatReceived"] as const) {
      const invalid = field === "bahtPaid" ? [99, 200001] : field === "fee" ? [-1, 5001, 1201] : [999, 50000001];
      for (const value of invalid) {
        const result = proposal({ [field]: value });
        expect(result[field]).toBeNull();
        expect(result.confidence[field]).toBe("low");
      }
    }
    expect(proposal({ bahtPaid: 150, fee: 51, feeIncludedInBahtPaid: true }))
      .toMatchObject({ bahtPaid: null, fee: 51, confidence: { bahtPaid: "low" } });
    expect(proposal({ bahtPaid: 6000, fee: 1100, feeIncludedInBahtPaid: true }).fee).toBeNull();
  });

  it("keeps inclusive amount boundaries and fees without a principal", () => {
    for (const bahtPaid of [100, 200000]) expect(proposal({ bahtPaid }).bahtPaid).toBe(bahtPaid);
    for (const fee of [0, 1200]) expect(proposal({ fee }).fee).toBe(fee);
    expect(proposal({ bahtPaid: null, fee: 5000 }).fee).toBe(5000);
    for (const amount of [1000, 50000000]) {
      expect(proposal({ kyatPromised: amount, kyatReceived: amount }))
        .toMatchObject({ kyatPromised: amount, kyatReceived: amount });
    }
  });

  it("rule 7: lowers each suspicious kyat amount and baht, keeping values", () => {
    for (const field of ["kyatPromised", "kyatReceived"] as const) {
      for (const amount of [299999, 1500001]) {
        const result = proposal({ [field]: amount });
        expect(result[field]).toBe(amount);
        expect(result.confidence[field]).toBe("low");
        expect(result.confidence.bahtPaid).toBe("low");
      }
    }
    for (const kyatPromised of [300000, 1500000]) {
      expect(proposal({ kyatPromised }).confidence.bahtPaid).toBe("high");
    }
  });

  it("rule 8: derives 882,353 kyat from 100,000 per 680 baht, marked low", () => {
    expect(proposal({ kyatPromised: null, quote: { kyat: 100000, baht: 680 } }))
      .toMatchObject({ kyatPromised: 882353, confidence: { kyatPromised: "low", bahtPaid: "high" } });
  });

  it("lowers promised and baht only when quote disagreement exceeds 2%", () => {
    for (const kyatPromised of [834959, 869041]) {
      expect(proposal({ kyatPromised, quote: { kyat: 142, baht: 1 } }).confidence)
        .toMatchObject({ kyatPromised: "low", bahtPaid: "low" });
    }
    for (const kyatPromised of [834960, 852000, 869040]) {
      expect(proposal({ kyatPromised, quote: { kyat: 142, baht: 1 } }).confidence)
        .toMatchObject({ kyatPromised: "high", bahtPaid: "high" });
    }
  });

  it("skips quotes with nonpositive numbers or a missing principal", () => {
    for (const quote of [{ kyat: 0, baht: 680 }, { kyat: -1, baht: 680 },
      { kyat: 100000, baht: 0 }, { kyat: 100000, baht: -1 }]) {
      expect(proposal({ kyatPromised: null, quote }).kyatPromised).toBeNull();
    }
    expect(proposal({ bahtPaid: null, kyatPromised: null, quote: { kyat: 100000, baht: 680 } }).kyatPromised).toBeNull();
  });

  it("ignores a quote outside 50–250 kyat per baht instead of filling in from it", () => {
    expect(proposal({ kyatPromised: null, quote: { kyat: 100000, baht: 68 } }).kyatPromised).toBeNull();
    expect(proposal({ kyatPromised: 852000, quote: { kyat: 100000, baht: 6800 } }).confidence.kyatPromised).toBe("high");
  });

  it("rule 9: lowers received confidence only above 105% of promised", () => {
    expect(proposal({ kyatReceived: 894601 }).confidence.kyatReceived).toBe("low");
    expect(proposal({ kyatReceived: 894600 }).confidence.kyatReceived).toBe("high");
    expect(proposal({ kyatPromised: null, kyatReceived: 894601 }).confidence.kyatReceived).toBe("high");
  });

  it("rule 10: rounds baht to two decimals and kyat to whole numbers", () => {
    expect(proposal({ bahtPaid: 6000.126, fee: 50.124, kyatPromised: 852000.6, kyatReceived: 852000.4 }))
      .toMatchObject({ bahtPaid: 6000.13, fee: 50.12, kyatPromised: 852001, kyatReceived: 852000 });
  });

  it("is deterministic and does not mutate model output", () => {
    const raw = sample({ fee: 50, feeIncludedInBahtPaid: true });
    const original = structuredClone(raw);
    expect(validateModelOutput(raw, today)).toEqual(validateModelOutput(raw, today));
    expect(raw).toEqual(original);
  });

  it("rejects nonfinite numbers including nested dates and quotes", () => {
    for (const number of [NaN, Infinity, -Infinity]) {
      for (const overrides of [{ bahtPaid: number }, { fee: number }, { kyatPromised: number },
        { kyatReceived: number }, { date: { year: number, month: 11, day: 22, calendar: "gregorian" as const } },
        { quote: { kyat: number, baht: 680 } }, { quote: { kyat: 100000, baht: number } }]) {
        expect(validateModelOutput(sample(overrides), today)).toEqual({ status: "invalid" });
      }
    }
  });

  it("exports strict JSON Schema with every object property required", () => {
    function check(node: unknown) {
      if (node === null || typeof node !== "object") return;
      const schema = node as Record<string, unknown>;
      if (schema.type === "object") {
        expect(schema.additionalProperties).toBe(false);
        expect(schema.required).toEqual(Object.keys(schema.properties as object));
      }
      for (const value of Object.values(schema)) {
        if (Array.isArray(value)) value.forEach(check);
        else check(value);
      }
    }
    check(modelOutputJsonSchema);
    expect(modelOutputSchema.safeParse(sample()).success).toBe(true);
  });
});
