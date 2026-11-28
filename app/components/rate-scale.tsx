import type { Dictionary, Language } from "@/lib/i18n/server";
import { formatDate, formatNumber } from "@/lib/i18n/format";
import { pickBenchmark, type Rate } from "@/lib/ledger/calc";
import { sampleBenchmarks } from "@/lib/sample-data";

// ponytail: fixed 128 to 150 kyat-per-baht window fits Nov 2026 rates; derive it from data if rates move out of range.
const MIN = 128;
const MAX = 150;
const at = (rate: number) => `${Math.min(100, Math.max(0, ((rate - MIN) / (MAX - MIN)) * 100))}%`;

export type Mark = { label: string; rate: number | null; strong?: boolean };

export function benchmarksFor(rates: Rate[], date: string) {
  return {
    bank: pickBenchmark(rates, "bank_worker", date)?.rate,
    border: pickBenchmark(rates, "border", date)?.rate,
  };
}

type Benchmarks = ReturnType<typeof benchmarksFor>;

export function BenchmarkNote({ d, lang, benchmarks }: { d: Dictionary; lang: Language; benchmarks: Benchmarks }) {
  const describe = (label: string, rate?: Rate) => rate &&
    `${label} ${formatNumber(rate.kyatPerBaht)} (${[rate.sourceName, formatDate(rate.effectiveOn, lang)].filter(Boolean).join(", ")})`;
  const text = [describe(d.scaleBorder, benchmarks.border), describe(d.scaleBank, benchmarks.bank)].filter(Boolean).join(". ");
  return <p className="benchmark-note">{text || d.noBenchmark} {d.benchmarkContext}</p>;
}

// One line from the bank rate to the border rate; marks show where a rate sits on it.
export function RateScale({ d, marks, benchmarks, compact = false }: { d: Dictionary; marks: Mark[]; benchmarks?: Benchmarks; compact?: boolean }) {
  const bank = benchmarks ? benchmarks.bank?.kyatPerBaht : sampleBenchmarks.bankWorker.rate;
  const border = benchmarks ? benchmarks.border?.kyatPerBaht : sampleBenchmarks.border.rate;
  return (
    <div className={`scale ${compact ? "scale-compact" : ""}`} role="img"
      aria-label={marks.map((m) => `${m.label} ${formatNumber(m.rate)}`).join(", ") + `. ${d.scaleBank} ${formatNumber(bank ?? null)}, ${d.scaleBorder} ${formatNumber(border ?? null)}`}>
      <div className="scale-track">
        {bank !== undefined && border !== undefined && <span className="scale-span" style={{ left: at(bank), right: `calc(100% - ${at(border)})` }} />}
        {marks.map((m) => m.rate !== null && (
          <span key={m.label} className={`scale-mark ${m.strong ? "strong" : ""}`} style={{ left: at(m.rate) }}>
            {!compact && <span className="scale-mark-label">{m.label}</span>}
          </span>
        ))}
      </div>
      {!compact && (
        <div className="scale-ticks" aria-hidden="true">
          {bank !== undefined && <span style={{ left: at(bank) }}>{d.scaleBank}<b>{formatNumber(bank)}</b></span>}
          {border !== undefined && <span style={{ left: at(border) }}>{d.scaleBorder}<b>{formatNumber(border, 0)}</b></span>}
        </div>
      )}
    </div>
  );
}
