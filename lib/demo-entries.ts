// kyatReceived is null until the worker knows what arrived; kyatPromised is null when the record didn't say.
export type Entry = { id?: string; source?: "photo" | "manual" | "sample"; date: string; broker: string; bahtPaid: number; fee: number; kyatPromised: number | null; kyatReceived: number | null };

const KEY = "remitlens:demo-entries";
const JUST_SAVED = "remitlens:just-saved";

export function readDemoEntries(): Entry[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function addDemoEntry(entry: Entry) {
  const id = `${entry.date}-${Date.now()}`;
  sessionStorage.setItem(KEY, JSON.stringify([{ ...entry, id }, ...readDemoEntries()]));
  markJustSaved(id);
  return id;
}

export function markJustSaved(id: string) {
  sessionStorage.setItem(JUST_SAVED, id);
}

export function peekJustSaved(): string | null {
  try {
    return sessionStorage.getItem(JUST_SAVED);
  } catch {
    return null;
  }
}

// Returns the id saved a moment ago, once, so the passbook stamps it on arrival only.
export function takeJustSaved(): string | null {
  const id = peekJustSaved();
  if (id) sessionStorage.removeItem(JUST_SAVED);
  return id;
}

export function updateDemoEntry(entry: Entry) {
  const entries = readDemoEntries();
  const index = entries.findIndex(e => e.id === entry.id);
  if (index < 0) throw new Error("missing_entry");
  entries[index] = entry;
  sessionStorage.setItem(KEY, JSON.stringify(entries));
}

export function deleteDemoEntry(id: string) {
  const entries = readDemoEntries();
  if (!entries.some(e => e.id === id)) throw new Error("missing_entry");
  sessionStorage.setItem(KEY, JSON.stringify(entries.filter(e => e.id !== id)));
  if (peekJustSaved() === id) sessionStorage.removeItem(JUST_SAVED);
}
