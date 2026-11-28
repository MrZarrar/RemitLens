import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import en from "@/lib/i18n/en.json";
import { PaymentBreakdown } from "./payment-breakdown";
it("shows principal, fee and total separately without calling a promise received", () => {
 const html=renderToStaticMarkup(createElement(PaymentBreakdown,{d:en,principal:1000,fee:20,promised:150000,received:null}));
 expect(html).toContain("1,020"); expect(html).toContain("150,000"); expect(html).toContain(en.fieldKyatReceived);
 expect(html).toContain("−");
});
it("keeps an unknown fee and total unknown",()=>{
 const html=renderToStaticMarkup(createElement(PaymentBreakdown,{d:en,principal:1000,fee:null,promised:null,received:0}));
 expect(html).toContain("−"); expect(html).toContain("0 MMK"); expect(html).toContain("Total baht paid</dt><dd>− THB</dd>");
});
