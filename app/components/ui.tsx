import type { Dictionary } from "@/lib/i18n/server";
import { formatNumber } from "@/lib/i18n/format";

export function SampleBadge({ d }: { d: Dictionary }) {
  return <span className="sample-badge">{d.sampleBadge}</span>;
}

// Shows the size of the gap and says which way it goes, so the sign never has to be read.
export function Difference({ value, percent, d }: { value: number | null; percent?: number | null; d: Dictionary }) {
  if (value === null) return <p className="difference-value">−</p>;
  return (
    <div className={`difference ${value > 0 ? "is-less" : "is-more"}`}>
      <p className="difference-value">
        {formatNumber(Math.abs(value), 0)} <span className="unit">MMK</span>
        {percent != null && <span className="percent">{formatNumber(Math.abs(percent), 1)}%</span>}
      </p>
      {value !== 0 && <p className="difference-words">{value > 0 ? d.lessThanBenchmark : d.moreThanBenchmark}</p>}
    </div>
  );
}

export function Stamp({ d, date, play }: { d: Dictionary; date: string; play: boolean }) {
  return (
    <span className={`stamp ${play ? "stamp-play" : ""}`} aria-hidden="true">
      <span className="stamp-word">{d.stampConfirmed}</span>
      <span className="stamp-date">{date}</span>
    </span>
  );
}
