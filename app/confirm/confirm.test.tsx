import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { BrokerDirectory } from "@/lib/broker-directory";
import { getI18n } from "@/lib/i18n/server";
import { getServerSupabase } from "@/lib/supabase/server";
import en from "@/lib/i18n/en.json";
import my from "@/lib/i18n/my.json";
import Confirm from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/i18n/server", () => ({ getI18n: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ isCloudConfigured: () => true }));

const from = vi.fn();
const range = vi.fn();
beforeEach(() => {
  vi.mocked(getI18n).mockResolvedValue({ dictionary: en, lang: "en" });
  from.mockReset().mockReturnValue({ select: () => ({ order: () => ({ abortSignal: () => ({ range }) }) }) });
  range.mockReset();
  vi.mocked(getServerSupabase).mockReturnValue({ from } as unknown as ReturnType<typeof getServerSupabase>);
});

const publicBroker = { key: "sample-public", label: "SAMPLE Public", is_sample: true };

it.each([["en", en], ["my", my]] as const)("renders editable manual and receipt fields before the directory resolves in %s", async (lang, dictionary) => {
  vi.mocked(getI18n).mockResolvedValue({ lang, dictionary });
  const query = Promise.withResolvers<{ data: typeof publicBroker[]; count: number }>();
  range.mockReturnValue(query.promise);
  try {
    for (const params of [{ mode: "manual" }, {}]) {
      const page = await Confirm({ searchParams: Promise.resolve(params) }) as ReactElement<{ directory: Promise<BrokerDirectory> }>;
      const html = renderToStaticMarkup(page);
      expect(html).toContain(dictionary.brokerDirectoryLoading);
      expect(html).toContain(params.mode ? dictionary.confirmIntroManual : dictionary.confirmSampleNote);
      expect(html).toMatch(/id="bahtPaid"[^>]*value="/);
      expect(html).toMatch(/id="fee"[^>]*required/);
      expect(html).toMatch(/id="broker"[^>]*maxLength="40"[^>]*value="/i);
      expect(html).toContain(dictionary.totalPaid);
      expect(html).toContain(dictionary.cloudSaveIntent);
      expect(html).not.toMatch(/<input[^>]*(?:id="(?:bahtPaid|broker)"[^>]*disabled|disabled[^>]*id="(?:bahtPaid|broker)")/);
      expect(html.includes('type="submit" disabled')).toBe(Boolean(params.mode));
      expect(html).not.toContain('id="share-rate"');
      expect(page.props.directory).toBeInstanceOf(Promise);
    }
    expect(from.mock.calls).toEqual([["community_brokers"], ["community_brokers"]]);
  } finally {
    query.resolve({ data: [publicBroker], count: 1 });
  }
}, 800);

it.each([true, false])("delivers empty and unavailable directories with distinct outcomes (%s)", async offline => {
  range.mockResolvedValue(offline ? { error: {} } : { data: [], count: 0 });
  const page = await Confirm({ searchParams: Promise.resolve({ mode: "manual" }) }) as ReactElement<{ directory: Promise<BrokerDirectory> }>;
  expect(page.props.directory).toBeInstanceOf(Promise);
  expect(await page.props.directory).toMatchObject(offline
    ? { source: "sample", brokers: expect.arrayContaining([expect.objectContaining({ is_sample: true })]) }
    : { source: "cloud", brokers: [] });
  expect(from).toHaveBeenCalledExactlyOnceWith("community_brokers");
});
