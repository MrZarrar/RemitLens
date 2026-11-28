import { usePathname } from "next/navigation";
import { Chrome } from "../components/chrome";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/lib/i18n/en.json";
import my from "@/lib/i18n/my.json";
import { getI18n } from "@/lib/i18n/server";
import { getServerSupabase } from "@/lib/supabase/server";
import Community from "./page";
import BrokerReviewPage from "./reviews/[broker]/page";

vi.mock("next/navigation", async importOriginal => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  usePathname: vi.fn(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/i18n/server", () => ({ getI18n: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ isCloudConfigured: () => true }));

function queryPage(data: object[]) {
  return { order: () => ({ abortSignal: () => ({ range: async () => ({ data, count: data.length }) }) }) };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
  vi.mocked(getI18n).mockResolvedValue({ lang: "en", dictionary: en });
  vi.mocked(getServerSupabase).mockReturnValue(null);
});
afterEach(() => vi.useRealTimers());

it("renders a review entry point on every rate row, including the withheld sample broker", async () => {
  const html = renderToStaticMarkup(await Community());
  expect(html).toContain(en.sampleBadge);
  expect(html.match(/href="\/community\/reviews\//g)).toHaveLength(5);
  expect(html).toContain(en.notEnoughReports);
  expect(html).toContain('href="/community/reviews/broker-e"');
  expect(html).toContain('aria-label="Reviews · Broker E"');
});

it("keeps the broker visible and explains cloud unavailability in both languages", async () => {
  expect(Object.keys(my).sort()).toEqual(Object.keys(en).sort());
  for (const [lang, dictionary] of [["en", en], ["my", my]] as const) {
    vi.mocked(getI18n).mockResolvedValue({ lang, dictionary });
    const html = renderToStaticMarkup(await BrokerReviewPage({ params: Promise.resolve({ broker: "broker-e" }) }));
    expect(html).toContain(`${dictionary.reviewTitle} · Broker E`);
    expect(html).toContain(dictionary.reviewSampleBroker);
    expect(html).toContain(dictionary.reviewCloudUnavailable);
    expect(html).not.toContain(dictionary.reviewWrite);
  }
});

it("uses the shared catalogue label and waits for cloud review reads", async () => {
  const eq = vi.fn(() => ({
    maybeSingle: async () => ({ data: { key: "broker-e", label: "SAMPLE Broker E", is_sample: false }, error: null }),
  }));
  const from = vi.fn(() => ({ select: () => ({ eq }) }));
  vi.mocked(getServerSupabase).mockReturnValue({ from } as unknown as ReturnType<typeof getServerSupabase>);
  const html = renderToStaticMarkup(await BrokerReviewPage({ params: Promise.resolve({ broker: "broker-e" }) }));
  expect(from).toHaveBeenCalledWith("community_brokers");
  expect(eq).toHaveBeenCalledWith("key", "broker-e");
  expect(html).toContain(`${en.reviewTitle} · SAMPLE Broker E`);
  expect(html).toContain(en.reviewLoading);
  expect(html).not.toContain(en.reviewWrite);
});

it("shows the cloud message for a catalogue link when the label cannot be loaded", async () => {
  const html = renderToStaticMarkup(await BrokerReviewPage({ params: Promise.resolve({ broker: "sample-catalogue-key" }) }));
  expect(html).toContain(en.reviewCloudUnavailable);
  expect(html).not.toContain("sample-catalogue-key");
});

it.each([true, false])("links registered brokers exactly once when recent rates are mixed or empty (%s)", async mixed => {
  const current = { key: "sample-current", label: "SAMPLE Current", is_sample: false };
  const quiet = { key: "sample-quiet", label: "SAMPLE Quiet", is_sample: false };
  const rpc = (name: string) => queryPage(name === "community_rates" && mixed
    ? [{ broker_key: current.key, label: current.label, reports: 3, workers: 2,
      median_rate: null, first_week: "2026-11-02", last_week: "2026-11-09", has_sample: false }]
    : []);
  const from = () => ({ select: () => queryPage([current, quiet]) });
  vi.mocked(getServerSupabase).mockReturnValue({ rpc, from } as unknown as ReturnType<typeof getServerSupabase>);
  const html = renderToStaticMarkup(await Community());
  expect(html.match(/href="\/community\/reviews\//g)).toHaveLength(2);
  expect(html).toContain('href="/community/reviews/sample-quiet"');
  expect(html).toContain('href="/community/reviews/sample-current"');
  expect(html).toContain(en.noRecentReports);
  expect(html).not.toContain(en.sampleBadge);
  if (mixed) expect(html).toContain('<p class="intro">2–15 Nov 2026</p>');
  else expect(html).not.toContain('class="intro"');
  expect(html.includes(en.notEnoughReports)).toBe(mixed);
});

it("marks the Community tab on nested reviews and the board and provides a return link", async () => {
  vi.mocked(usePathname).mockReturnValue("/community/reviews/broker-e");
  const page = await BrokerReviewPage({ params: Promise.resolve({ broker: "broker-e" }) });
  const reviewHtml = renderToStaticMarkup(<Chrome dictionary={en} lang="en">{page}</Chrome>);
  const reviewLinks = reviewHtml.match(/<a[^>]*href="\/community"[^>]*>/g) ?? [];
  expect(reviewLinks).toHaveLength(2);
  expect(reviewHtml).toContain(`>${en.reviewBack}</a>`);
  expect(reviewLinks[1]).toContain('class="tab active"');
  expect(reviewLinks[1]).toContain('aria-current="location"');

  vi.mocked(usePathname).mockReturnValue("/community");
  const board = renderToStaticMarkup(<Chrome dictionary={en} lang="en">{null}</Chrome>);
  expect(board.match(/<a[^>]*href="\/community"[^>]*>/)?.[0]).toContain('aria-current="page"');

  vi.mocked(usePathname).mockReturnValue("/community-guide");
  const other = renderToStaticMarkup(<Chrome dictionary={en} lang="en">{null}</Chrome>);
  expect(other.match(/<a[^>]*href="\/community"[^>]*>/)?.[0]).not.toContain("aria-current");
});

it.each([["en", en], ["my", my]] as const)("renders ranking, worker-reported issues and the visible rate in %s", async (lang, dictionary) => {
  vi.mocked(getI18n).mockResolvedValue({ lang, dictionary });
  const current = { key: "sample-ranked", label: "SAMPLE Ranked", is_sample: false };
  const withheld = { key: "sample-hidden", label: "SAMPLE Hidden", is_sample: false };
  const rate = { broker_key: current.key, label: current.label, reports: 6, workers: 5,
    median_rate: 145.6, first_week: "2026-11-02", last_week: "2026-11-09", has_sample: false };
  const queries = {
    community_rates: [rate, { ...rate, broker_key: withheld.key, workers: 4, median_rate: 250 }],
    broker_review_summaries: [{ broker_key: current.key, total: 24, positive: 18, negative: 4, issues: 2 }],
  };
  const rpc = (name: keyof typeof queries) => queryPage(queries[name]);
  const from = () => ({ select: () => queryPage([current, withheld]) });
  vi.mocked(getServerSupabase).mockReturnValue({ rpc, from } as unknown as ReturnType<typeof getServerSupabase>);
  const html = renderToStaticMarkup(await Community());
  expect(html).toContain(dictionary.communityRankingNote);
  expect(html).toContain(dictionary.communityRank.replace("{rank}", "1"));
  expect(html).toContain(dictionary.communityReviewCounts.replace("{positive}", "18").replace("{total}", "24"));
  expect(html).toContain(dictionary.communityReviewCounts.replace("{positive}", "0").replace("{total}", "0"));
  expect(html).toContain(dictionary.communityPaymentIssues.replace("{count}", "2"));
  expect(html).toContain("145.6");
  expect(html).toContain(dictionary.notEnoughReports);
  expect(html).not.toContain(">250");
});
