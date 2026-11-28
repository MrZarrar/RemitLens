export function rateGot(kyatReceived: number, bahtPaid: number): number | null {
  if (bahtPaid <= 0 || !Number.isFinite(bahtPaid) || !Number.isFinite(kyatReceived)) return null;
  return kyatReceived / bahtPaid;
}

export function differenceKyat(bahtPaid: number, benchmark: number, kyatReceived: number): number | null {
  if (bahtPaid <= 0 || ![bahtPaid, benchmark, kyatReceived].every(Number.isFinite)) return null;
  return bahtPaid * benchmark - kyatReceived;
}

export function differencePercent(bahtPaid: number, benchmark: number, kyatReceived: number): number | null {
  const difference = differenceKyat(bahtPaid, benchmark, kyatReceived);
  if (difference === null || benchmark <= 0) return null;
  return (difference / (bahtPaid * benchmark)) * 100;
}

// Everything below follows docs/data-model.md (T09). Full precision here; round only for display.

const finite = (...values: number[]) => values.every(Number.isFinite);

// The fee expressed in kyat at the benchmark.
export function feeKyat(fee: number, benchmark: number): number | null {
  if (fee < 0 || benchmark <= 0 || !finite(fee, benchmark)) return null;
  return fee * benchmark;
}

// The whole cost: the rate difference plus the fee, (P + F) × B − K.
export function totalDifferenceKyat(bahtPaid: number, fee: number, benchmark: number, kyat: number): number | null {
  if (bahtPaid <= 0 || fee < 0 || benchmark <= 0 || !finite(bahtPaid, fee, benchmark, kyat)) return null;
  return (bahtPaid + fee) * benchmark - kyat;
}

export function totalDifferencePercent(bahtPaid: number, fee: number, benchmark: number, kyat: number): number | null {
  const difference = totalDifferenceKyat(bahtPaid, fee, benchmark, kyat);
  return difference === null ? null : (difference / ((bahtPaid + fee) * benchmark)) * 100;
}

// Kyat promised but not received. Only when both are known.
export function deliveryGapKyat(kyatPromised: number | null, kyatReceived: number | null): number | null {
  if (kyatPromised === null || kyatReceived === null || !finite(kyatPromised, kyatReceived)) return null;
  return kyatPromised - kyatReceived;
}

export type RateKind = "border" | "bank_worker" | "cbm_online" | "cbm_reference";
export type Rate = { kind: RateKind; kyatPerBaht: number; effectiveOn: string; quotedAs?: string; dateNote?: string; sourceName?: string; sourceUrl?: string };
export type Benchmark = { rate: Rate; older: boolean };

const day = (isoDate: string) => Date.UTC(+isoDate.slice(0, 4), +isoDate.slice(5, 7) - 1, +isoDate.slice(8, 10)) / 86_400_000;

// The latest rate of this kind dated on or before the transfer; failing that, the earliest one up to 7 days after.
// Never interpolates. `older` is true when the benchmark is more than 31 days before the transfer.
export function pickBenchmark(rates: Rate[], kind: RateKind, sentOn: string): Benchmark | null {
  const sent = day(sentOn);
  const ofKind = rates.filter((r) => r.kind === kind && r.kyatPerBaht > 0);
  const before = ofKind.filter((r) => day(r.effectiveOn) <= sent).sort((a, b) => day(b.effectiveOn) - day(a.effectiveOn))[0];
  if (before) return { rate: before, older: sent - day(before.effectiveOn) > 31 };
  const after = ofKind.filter((r) => day(r.effectiveOn) - sent <= 7).sort((a, b) => day(a.effectiveOn) - day(b.effectiveOn))[0];
  return after ? { rate: after, older: false } : null;
}

export type LedgerEntry = { date: string; bahtPaid: number; fee: number; kyatPromised: number | null; kyatReceived: number | null };

// The kyat amount to compare: received if known, otherwise promised (the screen then says "promised, not yet confirmed").
export const kyatForComparison = (e: LedgerEntry) => e.kyatReceived ?? e.kyatPromised;

export type PassbookTotals = {
  bahtSent: number;
  feesBaht: number;
  kyatReceived: number;
  kyatPromisedPending: number;
  rateDifferenceKyat: number | null;   // Σ (P × B − K), each entry with its own dated benchmark
  totalDifferenceKyat: number | null;  // Σ ((P + F) × B − K): includes fees (proposed; see data-model.md)
  entriesWithoutBenchmark: number;
  averageRate: number | null;          // Σ K ÷ Σ P over entries with a kyat amount
};

export function passbookTotals(entries: LedgerEntry[], rates: Rate[], kind: RateKind = "border"): PassbookTotals {
  const totals: PassbookTotals = {
    bahtSent: 0, feesBaht: 0, kyatReceived: 0, kyatPromisedPending: 0,
    rateDifferenceKyat: null, totalDifferenceKyat: null, entriesWithoutBenchmark: 0, averageRate: null,
  };
  let kyatCompared = 0;
  let bahtCompared = 0;
  for (const e of entries) {
    totals.bahtSent += e.bahtPaid;
    totals.feesBaht += e.fee;
    if (e.kyatReceived !== null) totals.kyatReceived += e.kyatReceived;
    else if (e.kyatPromised !== null) totals.kyatPromisedPending += e.kyatPromised;

    const kyat = kyatForComparison(e);
    if (kyat === null) continue;
    kyatCompared += kyat;
    bahtCompared += e.bahtPaid;

    const benchmark = pickBenchmark(rates, kind, e.date);
    const rateDifference = benchmark && differenceKyat(e.bahtPaid, benchmark.rate.kyatPerBaht, kyat);
    const totalDifference = benchmark && totalDifferenceKyat(e.bahtPaid, e.fee, benchmark.rate.kyatPerBaht, kyat);
    if (rateDifference == null || totalDifference == null) {
      totals.entriesWithoutBenchmark += 1;
      continue;
    }
    totals.rateDifferenceKyat = (totals.rateDifferenceKyat ?? 0) + rateDifference;
    totals.totalDifferenceKyat = (totals.totalDifferenceKyat ?? 0) + totalDifference;
  }
  totals.averageRate = bahtCompared > 0 ? kyatCompared / bahtCompared : null;
  return totals;
}

// An explainer only, never stored: what the mandatory share would get at the official rate versus another rate.
// Say "reported": the online rate is reported for the 25%, not proven for every transfer (research/exchange-rates.md).
export function mandatoryPortionScenario({ baht, share = 0.25, officialRate, comparisonRate }: {
  baht: number; share?: number; officialRate: number; comparisonRate: number;
}) {
  if (baht <= 0 || share <= 0 || share > 1 || officialRate <= 0 || comparisonRate <= 0 || !finite(baht, share, officialRate, comparisonRate)) return null;
  const portionBaht = baht * share;
  const kyatAtOfficial = portionBaht * officialRate;
  const kyatAtComparison = portionBaht * comparisonRate;
  return { portionBaht, kyatAtOfficial, kyatAtComparison, differenceKyat: kyatAtComparison - kyatAtOfficial };
}
