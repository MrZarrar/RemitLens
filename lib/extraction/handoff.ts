// The capture screen passes the reader's answer to the confirm screen through sessionStorage.
// It holds only the proposed numbers or a refusal reason, never the photo.
const KEY = "remitlens:extract-result";

export function saveExtractResult(result: unknown) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(result));
  } catch {
    // Private browsing can block storage; the confirm screen then shows manual entry.
  }
}

// Returns the saved answer once, so a reload of the confirm screen doesn't reuse an old photo's numbers.
export function takeExtractResult(): unknown {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
