import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import en from "@/lib/i18n/en.json";
import my from "@/lib/i18n/my.json";
import { CaptureOptions } from "./capture-options";
import { ConfirmForm } from "../confirm/confirm-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ isCloudConfigured: () => false }));

describe("manual payment entry", () => {
  it.each([en, my])("offers a direct manual route alongside photo capture", (d) => {
    const html = renderToStaticMarkup(createElement(CaptureOptions, { d }));
    expect(html).toContain('href="/confirm?mode=manual"');
    expect(html).toContain(d.captureChoosePhoto);
    expect(html).toContain('href="/confirm"');
  });

  it("starts manual entry with empty amounts and no photo or sample claims", () => {
    const html = renderToStaticMarkup(createElement(ConfirmForm, { d: en, lang: "en", manual: true }));
    for (const field of ["bahtPaid", "fee", "kyatPromised", "kyatReceived", "broker"]) {
      expect(html).toMatch(new RegExp(`id="${field}"[^>]*value=""`));
    }
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
    expect(html).toContain(`value="${date}"`);
    expect(html).toContain(en.confirmIntroManual);
    expect(html).not.toContain(en.confirmIntro);
    expect(html).not.toContain(en.confirmSampleNote);
    expect(html).toMatch(/type="submit" disabled/);
  });

  it("keeps explicit sample entry prefilled", () => {
    const html = renderToStaticMarkup(createElement(ConfirmForm, { d: en, lang: "en" }));
    expect(html).toContain('value="6,000"');
    expect(html).toContain(en.confirmSampleNote);
  });
});
