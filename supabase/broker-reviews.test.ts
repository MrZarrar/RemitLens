import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import type { OwnBrokerReview } from "../lib/broker-reviews";

let db: PGlite;
let migration: string;
let revisionMigration: string;
let legacyReview: { review_id: string };
const broker = "broker-e";
const upgradeBroker = "broker-upgrade";
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon;
    create role authenticated;
    create role service_role;
    grant usage on schema public, auth to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `);
  for (const name of ["20261126120000_ledger", "20261126180000_community", "20261128140000_broker_reviews"]) {
    migration = await readFile(new URL(`migrations/${name}.sql`, import.meta.url), "utf8");
    await db.exec(migration);
  }
  await db.exec(`insert into public.community_brokers (key, label) values
    ('broker-a', 'Broker A'), ('broker-e', 'Broker E'), ('broker-upgrade', 'SAMPLE Upgrade');
    insert into public.community_reports (broker_key, week_start, rate_got, contributor_hash, is_sample)
    select 'broker-e', current_date, 140, 'sample-' || contributor, true from generate_series(1, 4) contributor;`);
  await db.exec("begin");
  await account(a);
  const legacy = await db.query<{ review_id: string }>(
    "select * from publish_broker_review($1, true, null, null, null, 'SAMPLE: Arrived.', null)", [upgradeBroker],
  );
  legacyReview = legacy.rows[0];
  await db.exec("reset role");
  await db.exec("commit");
  revisionMigration = await readFile(new URL("migrations/20261128150000_broker_review_revisions.sql", import.meta.url), "utf8");
  await db.exec(revisionMigration);
});
beforeEach(async () => { await db.exec("begin"); });
afterEach(async () => { await db.exec("rollback"); });
afterAll(async () => { await db?.close(); });

async function account(user: string) {
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user]);
}

function read(key = broker, after: string | null = null) {
  return db.query<{ review_id: string; note: string | null }>("select * from broker_reviews($1, $2)", [key, after]);
}
function own(key = broker) {
  return db.query<OwnBrokerReview>("select * from my_broker_review($1)", [key]);
}
async function put({
  key = broker, consent = true, payment = null, timing = null, fees = null, note = null, expected = null,
}: { key?: string; consent?: boolean; payment?: string | null; timing?: string | null; fees?: string | null;
  note?: string | null; expected?: Pick<OwnBrokerReview, "review_id" | "revision"> | null } = {}) {
  const result = await db.query<OwnBrokerReview>(
    "select * from publish_broker_review($1, $2, $3, $4, $5, $6, $7, $8)",
    [key, consent, payment, timing, fees, note, expected?.review_id ?? null, expected?.revision ?? null],
  );
  return result.rows[0];
}
function publicFields({ review_id, payment, timing, fees, note }: OwnBrokerReview) {
  return { review_id, payment, timing, fees, note };
}
function withdraw(id: string, key = broker) {
  return db.query("select withdraw_broker_review($1, $2) as withdrawn", [key, id]);
}

it("starts empty and publicly readable even for a withheld rate", async () => {
  await db.exec("set role anon");
  expect((await read()).rows).toEqual([]);
  expect((await db.query("select median_rate, workers from community_rates()")).rows)
    .toEqual([{ median_rate: null, workers: 4 }]);
});

it("publishes choices and plain text, edits in place, and withdraws only the chosen broker", async () => {
  await account(a);
  const feedback = { payment: "as_agreed", timing: "late", fees: "clear", note: "  SAMPLE: ရောက်ပါတယ်။  " };
  const saved = await put(feedback);
  expect(saved).toEqual({
    review_id: expect.any(String), revision: expect.any(String),
    payment: "as_agreed", timing: "late", fees: "clear", note: "SAMPLE: ရောက်ပါတယ်။",
  });
  expect(await put(feedback)).toEqual(saved);
  const otherBroker = await put({ key: "broker-a", note: "SAMPLE: Fee explained." });
  expect(otherBroker.review_id).not.toBe(saved.review_id);
  await db.exec("set role anon");
  expect((await read()).rows).toEqual([publicFields(saved)]);
  expect((await read("broker-a")).rows).toEqual([publicFields(otherBroker)]);
  expect((await db.query("select median_rate, workers from community_rates()")).rows)
    .toEqual([{ median_rate: null, workers: 4 }]);
  await account(a);
  const edited = await put({ timing: "on_time", expected: saved });
  expect(publicFields(edited)).toEqual({
    review_id: saved.review_id, payment: null, timing: "on_time", fees: null, note: null,
  });
  expect((await own()).rows).toEqual([edited]);
  expect((await read()).rows).toEqual([publicFields(edited)]);
  expect((await withdraw(saved.review_id)).rows).toEqual([{ withdrawn: true }]);
  expect((await withdraw(saved.review_id)).rows).toEqual([{ withdrawn: false }]);
  expect((await read()).rows).toEqual([]);
  expect((await own("broker-a")).rows).toEqual([otherBroker]);
});

it("binds editing and withdrawal to the owner even if another account supplies its revision", async () => {
  await account(a);
  const first = await put({ payment: "different" });
  await account(b);
  expect((await own()).rows).toEqual([]);
  const second = await put({ fees: "unclear" });
  expect(second.review_id).not.toBe(first.review_id);
  expect((await withdraw(first.review_id)).rows).toEqual([{ withdrawn: false }]);
  expect((await read()).rows).toEqual(expect.arrayContaining([publicFields(first), publicFields(second)]));
  await expect(put({ timing: "late", expected: first })).rejects.toMatchObject({ code: "P0002" });
});

it("rejects a stale new submission without overwriting the saved review", async () => {
  await account(a);
  const first = await put({ timing: "late" });
  await db.exec("savepoint stale");
  await expect(put({ timing: "on_time" })).rejects.toMatchObject({ code: "P0002" });
  await db.exec("rollback to savepoint stale");
  expect((await own()).rows).toEqual([first]);
});

it("rejects a stale edit after another tab removes a note, and allows the identical save to be retried", async () => {
  await account(a);
  const first = await put({ note: "SAMPLE: Arrived." });
  const tabA = (await own()).rows[0];
  const tabB = (await own()).rows[0];
  expect(tabA).toEqual(first);
  expect(tabB).toEqual(first);
  const update = { timing: "on_time", expected: tabA };
  const edited = await put(update);
  expect(edited.revision).not.toBe(first.revision);
  expect(edited.review_id).toBe(first.review_id);
  expect(await put(update)).toEqual(edited);

  await db.exec("savepoint stale_edit");
  await expect(put({ fees: "clear", note: "SAMPLE: Arrived.", expected: tabB }))
    .rejects.toMatchObject({ code: "P0002", message: "review_changed" });
  await db.exec("rollback to savepoint stale_edit");
  expect((await own()).rows).toEqual([edited]);
  expect((await read()).rows).toEqual([publicFields(edited)]);
  expect((await withdraw(first.review_id)).rows).toEqual([{ withdrawn: true }]);
  await db.exec("savepoint withdrawn_edit");
  await expect(put(update)).rejects.toMatchObject({ code: "P0002", message: "review_changed" });
  await db.exec("rollback to savepoint withdrawn_edit");
  expect((await read()).rows).toEqual([]);
});

it("upgrades an existing review and removes the ID-only edit RPC even after replaying the first migration", async () => {
  await account(a);
  const previous = (await own(upgradeBroker)).rows[0];
  expect(previous).toEqual({ ...legacyReview, revision: expect.any(String) });
  expect((await read(upgradeBroker)).rows).toEqual([legacyReview]);
  await db.exec("reset role");
  await db.exec(migration);
  await account(a);
  expect((await own(upgradeBroker)).rows).toEqual([previous]);
  const saved = await put({ key: upgradeBroker, expected: previous, timing: "on_time" });
  expect(saved.review_id).toBe(legacyReview.review_id);
  await expect(db.query(
    "select * from publish_broker_review($1, true, null, null, null, 'SAMPLE: Arrived.', $2)", [upgradeBroker, saved.review_id],
  )).rejects.toMatchObject({ code: "42883" });
});

it("requires a revision when an existing review ID is supplied to the new save RPC", async () => {
  await account(a);
  const saved = await put({ payment: "different" });
  await expect(db.query(
    "select * from publish_broker_review($1, true, 'as_agreed', null, null, null, $2, null)", [broker, saved.review_id],
  )).rejects.toMatchObject({ code: "P0002", message: "review_changed" });
});

it("uses stable bounded pages and can load the owner's review separately from the first page", async () => {
  for (let i = 1; i <= 45; i++) {
    await account(`10000000-0000-4000-8000-${i.toString().padStart(12, "0")}`);
    await put({ timing: "on_time" });
  }
  await db.exec("set role anon");
  const first = (await read()).rows;
  const second = (await read(broker, first[19].review_id)).rows;
  const third = (await read(broker, second[19].review_id)).rows;
  expect([first.length, second.length, third.length]).toEqual([21, 21, 5]);
  expect(second[0]).toEqual(first[20]);
  expect(third[0]).toEqual(second[20]);
  expect(new Set([...first.slice(0, 20), ...second.slice(0, 20), ...third].map(row => row.review_id)).size).toBe(45);
  const firstIds = new Set(first.map(row => row.review_id));
  const ownerOutsideFirstPage = await (async () => {
    for (let i = 1; i <= 45; i++) {
      await account(`10000000-0000-4000-8000-${i.toString().padStart(12, "0")}`);
      const review = (await own()).rows[0];
      if (!firstIds.has(review.review_id)) return review;
    }
  })();
  expect(ownerOutsideFirstPage).toBeDefined();
  expect(await put({ fees: "unexpected", expected: ownerOutsideFirstPage }))
    .toMatchObject({ review_id: ownerOutsideFirstPage!.review_id, fees: "unexpected" });
});

it("keeps published reviews on migration rerun and stores only broker-scoped hashes", async () => {
  await account(a);
  const first = await put({ timing: "not_arrived" });
  await put({ key: "broker-a", timing: "on_time" });
  await db.exec("reset role");
  await db.exec(migration);
  await db.exec(revisionMigration);
  const rows = (await db.query("select * from private.broker_reviews where broker_key <> $1", [upgradeBroker])).rows;
  expect(rows).toHaveLength(2);
  expect(rows).toEqual(expect.arrayContaining([{
    ...first, broker_key: broker, owner_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
  }]));
  expect(new Set(rows.map(row => (row as { owner_hash: string }).owner_hash)).size).toBe(2);
  expect((await read()).rows).toEqual([publicFields(first)]);
  await account(a);
  expect((await own()).rows).toEqual([first]);
});

it.each(["anon", "authenticated", "service_role"])("blocks direct table reads by %s", async role => {
  await db.exec(`set role ${role}`);
  await expect(db.query("select * from private.broker_reviews")).rejects.toMatchObject({ code: "42501" });
});
it.each(["anon", "authenticated", "service_role"])("revokes raw table and hash helper grants for %s", async role => {
  expect((await db.query(`
    select has_table_privilege($1, 'private.broker_reviews', 'SELECT, INSERT, UPDATE, DELETE') as raw_table,
           has_function_privilege($1, 'private.broker_review_owner(text)', 'EXECUTE') as hash_helper
  `, [role])).rows).toEqual([{ raw_table: false, hash_helper: false }]);
});
it.each([
  "my_broker_review('broker-e')",
  "publish_broker_review('broker-e', true, 'as_agreed', null, null, null, null, null)",
  `withdraw_broker_review('broker-e', '${a}')`,
])("blocks anonymous execution of %s", async call => {
  await db.exec("set role anon");
  await expect(db.query(`select ${call}`)).rejects.toMatchObject({ code: "42501" });
});
it("requires a JWT subject for mutations even with the authenticated role", async () => {
  await db.exec("set role authenticated");
  await expect(put({ payment: "as_agreed" })).rejects.toMatchObject({ code: "42501" });
});

it.each([
  ["consent", { consent: false, note: "SAMPLE: Arrived." }, "review_consent"],
  ["empty", {}, "review_empty"],
  ["space", { note: "　\n\t \u200B" }, "review_empty"],
  ["punctuation", { note: "……!!!" }, "review_empty"],
  ["emoji only", { note: "👍" }, "review_empty"],
  ["length", { note: "က".repeat(301) }, "review_length"],
  ["invalid choice", { payment: "invented", note: "SAMPLE: Arrived." }, "review_choices"],
  ["email", { note: "SAMPLE: Worker＠example.invalid" }, "review_contact"],
  ["URL", { note: "SAMPLE: https://example.invalid" }, "review_contact"],
  ["bare domain", { note: "SAMPLE: example.com" }, "review_contact"],
  ["phone", { note: "SAMPLE: ၀၀၀-၀၀၀-၀၀၀၀" }, "review_contact"],
  ["bidi controls", { note: "SAMPLE: A\u202eB" }, "review_characters"],
  ["unknown broker", { key: "unknown", payment: "as_agreed" }, "review_broker"],
] as const)("rejects %s at the database boundary", async (_name, input, message) => {
  await account(a);
  await expect(put(input)).rejects.toMatchObject({ code: "22023", message });
});

it("accepts Burmese-only and supplementary characters within the Unicode length limit", async () => {
  await account(a);
  const note = "ရောက်ပါတယ်။ 👍".padEnd(300, "က");
  expect(await put({ note })).toMatchObject({ note });
});

it("accepts a note of exactly 300 code points including supplementary characters", async () => {
  await account(a);
  const note = "က" + "👍".repeat(299);
  expect(await put({ note })).toMatchObject({ note });
});

it("summarizes all published reviews, including pre-migration and note-only rows, with aggregate-only grants", async () => {
  const summarySql = await readFile(new URL("migrations/20261128160000_broker_review_summaries.sql", import.meta.url), "utf8");
  await db.exec(`
    insert into private.broker_reviews (broker_key, owner_hash, payment, note)
    select 'broker-e', 'SAMPLE historical ' || n, 'as_agreed', null
    from generate_series(1, 25) n;
  `);
  await account(a);
  const saved = await put({ payment: "different", timing: "not_arrived", fees: "clear" });
  await account(b);
  await put({ timing: "late", fees: "unclear" });
  await db.exec("reset role");
  await db.exec(summarySql);
  await db.exec(summarySql);
  const summaries = () => db.query("select * from public.broker_review_summaries() order by broker_key");

  await db.exec("set role anon");
  expect((await read()).rows).toHaveLength(21);
  expect((await summaries()).rows).toEqual([
    { broker_key: broker, total: 27, positive: 25, negative: 2, issues: 1 },
    { broker_key: upgradeBroker, total: 1, positive: 0, negative: 0, issues: 0 },
  ]);
  expect((await db.query("select median_rate, workers from community_rates()")).rows)
    .toEqual([{ median_rate: null, workers: 4 }]);

  await account(a);
  await put({ fees: "clear", expected: saved });
  expect((await summaries()).rows[0]).toEqual({ broker_key: broker, total: 27, positive: 26, negative: 1, issues: 0 });
  expect((await withdraw(saved.review_id)).rows).toEqual([{ withdrawn: true }]);
  expect((await summaries()).rows[0]).toEqual({ broker_key: broker, total: 26, positive: 25, negative: 1, issues: 0 });
  await db.exec("set role service_role");
  await expect(summaries()).rejects.toMatchObject({ code: "42501" });
});

it.each([
  ["different", null, null, 0, 1, 1],
  [null, "not_arrived", null, 0, 1, 1],
  ["as_agreed", null, "unexpected", 0, 1, 0],
  [null, "on_time", null, 1, 0, 0],
])("classifies guided choices %s / %s / %s independently", async (payment, timing, fees, positive, negative, issues) => {
  const sql = await readFile(new URL("migrations/20261128160000_broker_review_summaries.sql", import.meta.url), "utf8");
  await db.exec(sql);
  await account(a);
  await put({ payment, timing, fees });
  expect((await db.query("select * from broker_review_summaries() where broker_key = $1", [broker])).rows)
    .toEqual([{ broker_key: broker, total: 1, positive, negative, issues }]);
});
