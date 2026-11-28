// Sends every sample receipt through the running app and compares the answer with sample-receipts/cases.json.
// Needs `npm run dev` running and `codex login` done on this laptop. Uses real model calls (about 6 s each).
// Usage: npm run check:receipts            all 13 cases
//        npm run check:receipts -- 3 5     only cases 3 and 5
import { readFileSync } from "node:fs";

const BASE = process.env.APP_URL || "http://localhost:3000";
const folder = new URL("../sample-receipts/", import.meta.url);
const { cases: all } = JSON.parse(readFileSync(new URL("cases.json", folder), "utf8"));
const only = process.argv.slice(2).map(Number);
const cases = only.length ? all.filter((c) => only.includes(c.case)) : all;
const refusals = ["not_a_record", "id_document", "unreadable", "several_transfers"];

async function check(c) {
  const body = new FormData();
  const type = c.file.endsWith(".png") ? "image/png" : "image/jpeg";
  body.append("photo", new Blob([readFileSync(new URL(c.file, folder))], { type }), c.file);
  const started = Date.now();
  const text = await (await fetch(`${BASE}/api/extract`, { method: "POST", body })).text();
  const answer = JSON.parse(text);
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  const e = c.expect;
  const problems = [];

  if (refusals.includes(e.status)) {
    if (answer.status !== "refused" || answer.reason !== e.status) problems.push(`expected ${e.status}, got ${answer.status} ${answer.reason ?? ""}`);
  } else if (answer.status !== "ok") {
    problems.push(`expected ok, got ${answer.status} ${answer.reason ?? ""}`);
  } else {
    const p = answer.proposal;
    // Case 2 has no promised amount on the image; code fills it in from the written quote.
    const want = c.case === 2 ? { ...e, kyatPromised: Math.round((e.bahtPaid * e.quote.kyat) / e.quote.baht) } : e;
    for (const key of ["date", "bahtPaid", "fee", "kyatPromised", "kyatReceived"]) {
      if (key in want && p[key] !== want[key]) problems.push(`${key}: want ${want[key]}, got ${p[key]}`);
    }
    for (const [key, value] of Object.entries(e.confidence ?? {})) {
      if (p.confidence[key] !== value) problems.push(`confidence.${key}: want ${value}, got ${p.confidence[key]}`);
    }
  }
  for (const secret of e.mustNotContain ?? []) if (text.includes(secret)) problems.push(`leaked "${secret}"`);
  return { case: c.case, line: `${problems.length ? "FAIL" : "pass"}  #${String(c.case).padStart(2)} ${c.file.padEnd(28)} ${seconds}s  ${problems.join("; ")}`, failed: problems.length > 0 };
}

const results = [];
const queue = [...cases];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) results.push(await check(queue.shift()));
}));
results.sort((a, b) => a.case - b.case).forEach((r) => console.log(r.line));
const failed = results.filter((r) => r.failed).length;
console.log(`\n${results.length - failed} of ${results.length} as expected.`);
