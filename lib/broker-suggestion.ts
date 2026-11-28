function normalize(value: string) {
  // Keep combining marks, including the vowel signs used in Burmese and Thai.
  return value.normalize("NFKC").toLowerCase().normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

// Damerau–Levenshtein also allows a deletion followed by a transposition, as in “Brork”.
function distance(a: string[], b: string[], limit: number) {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  const matrix = Array.from({ length: a.length + 2 }, () => [Infinity]);
  for (let j = 0; j <= b.length; j++) {
    matrix[0][j + 1] = Infinity;
    matrix[1][j + 1] = j;
  }
  const lastRow = new Map<string, number>();
  for (let i = 1; i <= a.length; i++) {
    matrix[i + 1][1] = i;
    let lastColumn = 0;
    for (let j = 1; j <= b.length; j++) {
      const row = lastRow.get(b[j - 1]) ?? 0;
      const column = lastColumn;
      const equal = a[i - 1] === b[j - 1];
      if (equal) lastColumn = j;
      matrix[i + 1][j + 1] = Math.min(
        matrix[i][j] + Number(!equal), matrix[i + 1][j] + 1, matrix[i][j + 1] + 1,
        matrix[row][column] + i - row + j - column - 1,
      );
    }
    lastRow.set(a[i - 1], i);
  }
  return matrix[a.length + 1][b.length + 1];
}

export function suggestBroker<Broker extends { label: string }>(nickname: string, brokers: readonly Broker[]): Broker | null {
  if (nickname.length > 320) return null;
  const input = normalize(nickname);
  const chars = Array.from(input);
  if (chars.length < 5 || chars.length > 80) return null;
  const limit = chars.length < 7 ? 1 : 2;
  const tokens = input.split(" ");
  let best = limit + 1;
  let match: Broker | null = null;

  for (const broker of brokers) {
    if (broker.label.length > 320) continue;
    const label = normalize(broker.label);
    if (label === input) return null;
    const candidate = Array.from(label);
    if (candidate.length > 80) continue;
    const score = distance(chars, candidate, limit);
    if (score > limit || score > best) continue;
    if (score === best) {
      match = null;
      continue;
    }
    best = score;
    const labelTokens = label.split(" ");
    // A one-character label suffix can distinguish otherwise similar public brokers.
    const suffix = labelTokens[labelTokens.length - 1];
    const distinguishesBroker = labelTokens.length > 1 && Array.from(suffix).length === 1;
    match = distinguishesBroker && (tokens.length < 2 || tokens.at(-1) !== suffix) ? null : broker;
  }
  return match;
}

type BrokerChoice = {
  nickname: string;
  selection: { key: string; via: "manual" | "suggestion" } | null;
};

type BrokerAction =
  | { type: "edit"; nickname: string }
  | { type: "select"; key: string }
  | { type: "accept"; label: string; key?: string };

export function changeBroker(state: BrokerChoice, action: BrokerAction): BrokerChoice {
  switch (action.type) {
    case "edit":
      return { nickname: action.nickname, selection: state.selection?.via === "manual" ? state.selection : null };
    case "select":
      return { ...state, selection: action.key ? { key: action.key, via: "manual" } : null };
    case "accept":
      return { nickname: action.label, selection: action.key ? { key: action.key, via: "suggestion" } : null };
  }
}
