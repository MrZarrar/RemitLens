import { modelOutputSchema, type ExtractResponse, type Proposal } from "./schema";

export type ValidationResult =
  | Exclude<ExtractResponse, { status: "error" }>
  | { status: "invalid" };

export function validateModelOutput(raw: unknown, today: string): ValidationResult {
  const parsed = modelOutputSchema.safeParse(raw);
  if (!parsed.success) return { status: "invalid" };
  const model = parsed.data;
  if (model.status !== "ok") return { status: "refused", reason: model.status };

  const proposal: Proposal = {
    date: today,
    bahtPaid: model.bahtPaid,
    fee: model.fee,
    kyatPromised: model.kyatPromised,
    kyatReceived: model.kyatReceived,
    confidence: {
      date: model.confidence.date,
      bahtPaid: model.confidence.bahtPaid,
      fee: model.confidence.fee,
      kyatPromised: model.confidence.kyatPromised,
      kyatReceived: model.confidence.kyatReceived,
    },
  };
  const confidence = proposal.confidence;

  if (model.feeIncludedInBahtPaid === true && proposal.fee !== null && proposal.bahtPaid !== null) {
    proposal.bahtPaid -= proposal.fee;
  }

  if (model.date === null) {
    confidence.date = "low";
  } else {
    let { year } = model.date;
    const { month, day, calendar } = model.date;
    // Thai banking apps often print the Buddhist Era year as two digits: "12 ม.ค. 66" is 12 January 2566 BE (2023).
    const twoDigit = year >= 0 && year < 100;
    if (calendar === "thai_buddhist") {
      year = (twoDigit ? 2500 + year : year) - 543;
    } else if (calendar === "gregorian") {
      if (twoDigit) year += 2000;
    } else if ((year >= 2560 && year <= 2580) || (twoDigit && year >= 60)) {
      // Unknown calendar: a Buddhist-looking year is a guess, so ask the worker to check it.
      year = (twoDigit ? 2500 + year : year) - 543;
      confidence.date = "low";
    } else if (twoDigit) {
      year += 2000;
      confidence.date = "low";
    }
    // Use UTC solely for calendar arithmetic, independent of the host timezone.
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    const tomorrow = Date.parse(`${today}T00:00:00Z`) + 86_400_000;
    const valid = [year, month, day].every(Number.isInteger)
      && date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day
      && date.getTime() >= Date.UTC(2023, 0, 1)
      && date.getTime() <= tomorrow;
    if (valid) proposal.date = date.toISOString().slice(0, 10);
    else confidence.date = "low";
  }

  if (proposal.bahtPaid !== null && (proposal.bahtPaid < 100 || proposal.bahtPaid > 200_000)) {
    proposal.bahtPaid = null;
    confidence.bahtPaid = "low";
  }
  if (proposal.fee !== null && (proposal.fee < 0 || proposal.fee > 5_000
    || (proposal.bahtPaid !== null && proposal.fee > proposal.bahtPaid * 0.2))) {
    proposal.fee = null;
    confidence.fee = "low";
  }
  for (const field of ["kyatPromised", "kyatReceived"] as const) {
    const amount = proposal[field];
    if (amount !== null && (amount < 1_000 || amount > 50_000_000)) {
      proposal[field] = null;
      confidence[field] = "low";
    }
  }

  for (const field of ["kyatPromised", "kyatReceived"] as const) {
    const amount = proposal[field];
    if (amount !== null && proposal.bahtPaid !== null) {
      const rate = amount / proposal.bahtPaid;
      if (rate < 50 || rate > 250) {
        confidence[field] = "low";
        confidence.bahtPaid = "low";
      }
    }
  }

  const quoteRate = model.quote !== null && model.quote.kyat > 0 && model.quote.baht > 0 ? model.quote.kyat / model.quote.baht : null;
  // A misread quote (outside 50–250 kyat per baht) is ignored rather than used to fill in an amount.
  if (model.quote !== null && quoteRate !== null && quoteRate >= 50 && quoteRate <= 250 && proposal.bahtPaid !== null) {
    const expected = Math.round(proposal.bahtPaid * model.quote.kyat / model.quote.baht);
    if (proposal.kyatPromised === null) {
      proposal.kyatPromised = expected;
      confidence.kyatPromised = "low";
    } else if (Math.abs(proposal.kyatPromised - expected) > expected * 0.02) {
      confidence.kyatPromised = "low";
      confidence.bahtPaid = "low";
    }
  }

  if (proposal.kyatPromised !== null && proposal.kyatReceived !== null
    && proposal.kyatReceived > proposal.kyatPromised * 1.05) {
    confidence.kyatReceived = "low";
  }

  for (const field of ["bahtPaid", "fee", "kyatPromised", "kyatReceived"] as const) {
    const amount = proposal[field];
    if (amount !== null) {
      const scale = field === "bahtPaid" || field === "fee" ? 100 : 1;
      proposal[field] = Math.round(amount * scale) / scale;
    }
  }
  return { status: "ok", proposal };
}
