import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import en from "@/lib/i18n/en.json";
import my from "@/lib/i18n/my.json";
import { PrivateAmounts } from "./amount-privacy";
import { Chrome } from "./chrome";

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname, useRouter: () => ({ refresh: vi.fn() }) }));

it.each([["en", en], ["my", my]] as const)("retains section navigation and screen privacy in %s", (lang, dictionary) => {
  for (const [pathname, tab, current] of [
    ["/calculator", "/capture", "page"],
    ["/confirm", "/capture", "page"],
    ["/community", "/community", "page"],
    ["/community/reviews/broker-e", "/community", "location"],
  ]) {
    usePathname.mockReturnValue(pathname);
    const html = renderToStaticMarkup(<Chrome dictionary={dictionary} lang={lang} initialHidden>
      <PrivateAmounts d={dictionary}>SAMPLE private amount</PrivateAmounts>
    </Chrome>);
    expect(html).toContain(`class="tab active" aria-current="${current}" href="${tab}"`);
    expect(html.match(/aria-current=/g)).toHaveLength(1);
    expect(html).toContain(dictionary.showAmounts);
    expect(html).toContain(dictionary.amountsHidden);
    expect(html).not.toContain("SAMPLE private amount");
  }
});
