import { getI18n } from "@/lib/i18n/server";
import { formatDateRange, formatNumber } from "@/lib/i18n/format";
import { loadCommunityRates, type CommunityBroker } from "@/lib/community";
import { SampleBadge } from "../components/ui";
import { Icon } from "../components/line-icon";
import { RateScale } from "../components/rate-scale";

export default async function Community() {
  const { dictionary: d, lang } = await getI18n();
  const { brokers, source, hasSample } = await loadCommunityRates();
  const shown = brokers.filter((b): b is CommunityBroker & { medianRate: number } => b.medianRate !== null)
    .sort((a, b) => b.medianRate - a.medianRate);
  const hidden = brokers.filter(b => b.medianRate === null);
  const first = brokers.map(b => b.firstDate).sort()[0];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  const latest = brokers.map(b => b.lastDate).sort().at(-1) ?? today;
  const last = latest > today ? today : latest;
  return <>
    <div className="page-heading"><h1>{d.communityTitle}</h1>{(source === "sample" || hasSample) && <SampleBadge d={d} />}</div>
    {first && <p className="intro">{formatDateRange(first, last, lang)}</p>}

    <section className="board">
      <RateScale d={d} marks={shown.map((b) => ({ label: b.label.replace(/^Broker /, ""), rate: b.medianRate }))} />
    </section>

    <ol className="ledger">
      {shown.map((b) => <li key={b.key} className="ledger-row broker-row">
        <span className="broker-letter" aria-hidden="true">{b.label.replace(/^Broker /, "")}</span>
        <div className="ledger-main">
          <p className="ledger-broker">{b.label}</p>
          <p className="muted small">{formatNumber(b.reports)} {d.reports}</p>
        </div>
        <div className="ledger-rate">
          <p className="muted small">{d.medianRate}</p>
          <p>{formatNumber(b.medianRate, 1)}</p>
        </div>
      </li>)}
      {hidden.map((b) => <li key={b.key} className="ledger-row broker-row is-thin">
        <span className="broker-letter" aria-hidden="true">{b.label.replace(/^Broker /, "")}</span>
        <div className="ledger-main">
          <p className="ledger-broker">{b.label}</p>
          <p className="muted small">{formatNumber(b.reports)} {d.reports}</p>
        </div>
        <p className="thin-note">{d.notEnoughReports}</p>
      </li>)}
    </ol>
    <footer className="privacy-note"><Icon name="shield" /><span>{d.communityFooter}</span></footer>
  </>;
}
