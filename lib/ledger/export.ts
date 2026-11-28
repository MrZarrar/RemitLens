import type { Entry } from "@/lib/demo-entries";
import { entryStatus, validateEntry } from "./entry";

export function entriesCsv(entries: Entry[]): string {
  const cell = (value: string | number | null) => {
    const text = value === null ? "" : String(value);
    return '"' + (/^[=+\-@\t\r\n]/.test(text) ? "'" + text : text).replaceAll('"','""') + '"';
  };
  const rows: (string | number | null)[][] = [["record_notice","sample","sent_on","principal_thb","fee_thb","total_paid_thb","promised_mmk","received_mmk","status"]];
  for (const entry of entries) {
    validateEntry(entry);
    rows.push(["Worker-entered record, not official proof","SAMPLE",entry.date,entry.bahtPaid,entry.fee,entry.bahtPaid+entry.fee,entry.kyatPromised,entry.kyatReceived,entryStatus(entry)]);
  }
  return rows.map(row=>row.map(cell).join(",")).join("\r\n") + "\r\n";
}
