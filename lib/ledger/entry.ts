import type { Entry } from "@/lib/demo-entries";

export type EntryValues = Record<"date" | "bahtPaid" | "fee" | "kyatPromised" | "kyatReceived" | "broker", string>;
export type EntryStatus = "awaiting" | "less" | "received";
export function entryStatus(entry: Entry): EntryStatus {
  if (entry.kyatReceived === null) return "awaiting";
  return entry.kyatPromised !== null && entry.kyatReceived < entry.kyatPromised ? "less" : "received";
}

export function validateEntry(entry: Omit<Entry, "id">) {
  const money = (n: number, max: number) => Number.isFinite(n) && n >= 0 && n <= max && Math.abs(n * 100 - Math.round(n * 100)) < 0.00001;
  const kyat = (n: number | null, zero: boolean) => n === null || (Number.isSafeInteger(n) && n >= (zero ? 0 : 1) && n <= 999999999999);
  const date = new Date(`${entry.date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== entry.date ||
    !money(entry.bahtPaid, 99999999.99) || entry.bahtPaid <= 0 || !money(entry.fee, 999999.99) ||
    !kyat(entry.kyatPromised, false) || !kyat(entry.kyatReceived, true) ||
    (entry.kyatPromised === null && entry.kyatReceived === null) || entry.broker.length > 40) throw new Error("invalid_entry");
}

export function parseEntry(values: EntryValues): Omit<Entry, "id"> {
  const number = (value: string) => value.trim() === "" ? NaN : Number(value.replaceAll(",", ""));
  const entry = { date: values.date, bahtPaid: number(values.bahtPaid), fee: number(values.fee),
    kyatPromised: values.kyatPromised.trim() === "" ? null : number(values.kyatPromised),
    kyatReceived: values.kyatReceived.trim() === "" ? null : number(values.kyatReceived), broker: values.broker.trim() };
  validateEntry(entry);
  return entry;
}

export function entryValues(entry: Entry): EntryValues {
  return { date: entry.date, bahtPaid: String(entry.bahtPaid), fee: String(entry.fee),
    kyatPromised: entry.kyatPromised === null ? "" : String(entry.kyatPromised),
    kyatReceived: entry.kyatReceived === null ? "" : String(entry.kyatReceived), broker: entry.broker };
}
