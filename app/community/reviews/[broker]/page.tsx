import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { COMMUNITY_BROKERS } from "@/lib/sample-data";
import { getServerSupabase } from "@/lib/supabase/server";
import { BrokerReviews } from "./broker-reviews";
import styles from "./reviews.module.css";

type Broker = { key: string; label: string; is_sample: boolean };
type BrokerLookup = { status: "ready"; broker: Broker }
  | { status: "unavailable"; broker: Broker | null }
  | { status: "missing" };

async function loadBroker(key: string): Promise<BrokerLookup> {
  const sample = COMMUNITY_BROKERS.find(broker => broker.key === key);
  try {
    const client = getServerSupabase();
    if (client) {
      const { data, error } = await client.from("community_brokers")
        .select("key, label, is_sample").eq("key", key).maybeSingle<Broker>();
      if (!error && data) return { status: "ready", broker: data };
      if (!error && !sample) return { status: "missing" };
    }
  } catch {
    // The bundled catalogue keeps sample broker pages available when cloud setup is missing.
  }
  return { status: "unavailable", broker: sample ? { ...sample, is_sample: true } : null };
}

export default async function ReviewPage({ params }: { params: Promise<{ broker: string }> }) {
  const { broker: key } = await params;
  const [lookup, { dictionary: d }] = await Promise.all([loadBroker(key), getI18n()]);
  if (lookup.status === "missing") notFound();
  const { broker } = lookup;

  return <>
    <Link className={`text-link ${styles.back}`} href="/community">{d.reviewBack}</Link>
    <div className="page-heading">
      <h1 className={styles.title}>{broker ? `${d.reviewTitle} · ${broker.label}` : d.reviewTitle}</h1>
      {broker?.is_sample && <span className="sample-badge">{d.reviewSampleBroker}</span>}
    </div>
    {lookup.status === "ready"
      ? <BrokerReviews key={lookup.broker.key} broker={lookup.broker.key} label={lookup.broker.label} d={d} />
      : <p className="muted">{d.reviewCloudUnavailable}</p>}
  </>;
}
