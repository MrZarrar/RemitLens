import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect,it } from "vitest";
import en from "@/lib/i18n/en.json";
import { AmountPrivacyContext, PrivateAmounts } from "./amount-privacy";
it("removes financial content from rendered DOM when screen privacy is on",()=>{
 const html=renderToStaticMarkup(createElement(AmountPrivacyContext.Provider,{value:true},createElement(PrivateAmounts,{d:en},"SENSITIVE 123456")));
 expect(html).not.toContain("123456");expect(html).not.toContain("SENSITIVE");expect(html).toContain("Amounts hidden");
});
it("shows the original content when privacy is off",()=>{
 expect(renderToStaticMarkup(createElement(PrivateAmounts,{d:en},"123456"))).toContain("123456");
});
