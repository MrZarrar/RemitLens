import { MIN_WORKERS, type CommunityBroker } from "./community";

function wilsonLowerBound(positive: number, count: number) {
  const z = 1.96;
  const proportion = positive / count;
  const adjustment = z ** 2 / count;
  return (proportion + adjustment / 2 - z * Math.sqrt((proportion * (1 - proportion) + adjustment / 4) / count))
    / (1 + adjustment);
}

const byKey = (a: CommunityBroker, b: CommunityBroker) => a.key < b.key ? -1 : Number(a.key > b.key);

export function rankBrokers(brokers: CommunityBroker[], rateSource: "sample" | "cloud") {
  const ranked = [];
  const unranked = [];
  for (const broker of brokers) {
    const { reviews } = broker;
    if (!reviews?.positive) {
      unranked.push(broker);
      continue;
    }
    const classified = reviews.positive + reviews.negative;
    const score = wilsonLowerBound(reviews.positive, classified);
    // Within a band, missing, withheld and offline fixture rates sort after eligible medians.
    const rate = rateSource === "cloud" && (broker.workers ?? 0) >= MIN_WORKERS ? broker.medianRate : null;
    ranked.push({ broker, classified, score, band: Math.floor(score * 20), rate: rate ?? 0 });
  }
  ranked.sort((a, b) => b.band - a.band || b.rate - a.rate || b.score - a.score ||
    b.classified - a.classified || byKey(a.broker, b.broker));
  return [
    ...ranked.map(({ broker }, index) => ({ ...broker, rank: index + 1 })),
    ...unranked.sort(byKey).map(broker => ({ ...broker, rank: null })),
  ];
}
