import { expect, it } from "vitest";
import { quotePreview } from "./quote";
it("keeps a quote's payout separate from the all-in effective rate",()=>{
 expect(quotePreview(1000,20,150)).toEqual({payout:150000,totalPaid:1020,effectiveRate:150000/1020});
 expect(quotePreview(1000,0,150)?.effectiveRate).toBe(150);
});
it.each([[0,0,150],[1000,-1,150],[1000,0,0],[NaN,0,150],[1000,Infinity,150],[1e308,0,1e308]])("rejects unusable quotes %j",(p,f,r)=>expect(quotePreview(p,f,r)).toBeNull());
