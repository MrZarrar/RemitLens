import { expect, it } from "vitest";
import { entriesCsv } from "./export";
const entry={id:"private-id",date:"2026-11-26",bahtPaid:1000,fee:20,kyatPromised:150000,kyatReceived:null,broker:'=HYPERLINK("private")'};
it("exports only supplied records with fees, pending receipt and a sample/not-proof notice",()=>{
 const csv=entriesCsv([entry]);
 expect(csv).toContain('"1020"');expect(csv).toContain('"awaiting"');expect(csv).toContain('SAMPLE');expect(csv).toContain('not official proof');
 expect(csv).not.toContain('private-id');expect(csv).not.toContain('HYPERLINK');expect(csv).not.toContain('broker');
 expect(csv.trim().split('\r\n')).toHaveLength(2);
});
it("keeps received zero distinct from unknown and rejects invalid numeric payloads",()=>{
 expect(entriesCsv([{...entry,kyatReceived:0}])).toContain('"0","less"');
 expect(()=>entriesCsv([{...entry,bahtPaid:Infinity}])).toThrow();
 expect(()=>entriesCsv([{...entry,date:'=1+1'}])).toThrow();
});
