import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { formatDateRange, formatNumber } from "@/lib/i18n/format";
import { loadCommunityRates, MIN_WORKERS, type CommunityBroker } from "@/lib/community";
import { rankBrokers } from "@/lib/community-ranking";
import { SampleBadge } from "../components/ui";
import { Icon } from "../components/line-icon";
import { RateScale } from "../components/rate-scale";
import styles from "./community.module.css";

function ReviewLink({ broker, label }: { broker: CommunityBroker; label: string }) {
  return <Link href={`/community/reviews/${encodeURIComponent(broker.key)}`}
    className={`text-link ${styles.reviewLink}`} aria-label={`${label} · ${broker.label}`}>
    {label}
  </Link>;
}

export default async function Community() {
  const { dictionary: d, lang } = await getI18n();
  const { brokers, hasSample, source } = await loadCommunityRates();
  const shown = brokers.filter((b): b is CommunityBroker & { medianRate: number } => b.medianRate !== null)
    .sort((a, b) => b.medianRate - a.medianRate);
  const board = rankBrokers(brokers, source);
  const allSample = hasSample && brokers.every(b => b.isSample);
  const first = brokers.map(b => b.firstDate).filter(date => date !== null).sort()[0];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  const latest = brokers.map(b => b.lastDate).filter(date => date !== null).sort().at(-1);
  const last = latest && latest > today ? today : latest;
  return <>
    <div className="page-heading"><h1>{d.communityTitle}</h1>{allSample && <SampleBadge d={d} />}</div>
    {first && last && first <= last && <p className="intro">{formatDateRange(first, last, lang)}</p>}

    {shown.length > 0 && <section className="board">
      <RateScale d={d} marks={shown.map((b) => ({ label: b.label.replace(/^Broker /, ""), rate: b.medianRate }))} />
    </section>}

    {source === "sample" && <p className={`muted small ${styles.rankingNote}`}>{d.communityOfflineRates}</p>}
    {brokers.length === 0 && <p className="muted">{d.noCommunityBrokers}</p>}
    {brokers.length > 0 && <>
      <p className={`muted small ${styles.rankingNote}`}>{d.communityRankingNote}</p>
      <ul className="ledger">
        {board.map(b => <li key={b.key} className={`ledger-row ${styles.brokerRow}`}>
          <div>
            <h2 className={styles.brokerName}>{b.label}</h2>
            {b.isSample && !allSample && <SampleBadge d={d} />}
            {b.rank !== null
              ? <p className={styles.rank}>{d.communityRank.replace("{rank}", formatNumber(b.rank))}</p>
              : <p className="muted small">{d.communityUnranked}</p>}
            {b.reports !== null && b.reports > 0 && <p className="muted small">{formatNumber(b.reports)} {d.reports}</p>}
          </div>
          {b.medianRate !== null ? <div className="ledger-rate">
            <p className="muted small">{d.medianRate}</p>
            <p>{formatNumber(b.medianRate, 1)}</p>
            <p className="muted small">{d.kyatPerBaht}</p>
          </div> : <p className="thin-note">
            {b.reports === null || (b.workers ?? 0) >= MIN_WORKERS
              ? d.communityRatesUnavailable : b.reports === 0 ? d.noRecentReports : d.notEnoughReports}
          </p>}
          <div className={styles.reviewSummary}>
            <p className="muted small">{b.reviews ? d.communityReviewCounts
              .replace("{positive}", formatNumber(b.reviews.positive)).replace("{total}", formatNumber(b.reviews.total))
              : d.communityReviewCountsUnavailable}</p>
            {!!b.reviews?.issues && <p className={styles.issue}>
              <Icon name="alert" />{d.communityPaymentIssues.replace("{count}", formatNumber(b.reviews.issues))}
            </p>}
          </div>
          <ReviewLink broker={b} label={d.reviewLink} />
        </li>)}
      </ul>
    </>}
    <footer className="privacy-note"><Icon name="shield" /><span>{d.communityFooter}</span></footer>
  </>;
}
