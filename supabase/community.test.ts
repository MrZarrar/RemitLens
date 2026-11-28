import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

let db: PGlite;
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";

async function setup() {
  for (const file of ["migrations/20261126120000_ledger.sql", "migrations/20261126180000_community.sql", "seed.sql"]) {
    await db.exec(await readFile(new URL(file, import.meta.url), "utf8"));
  }
}

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));
  db = new PGlite();
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon;
    create role authenticated;
    create role service_role;
    grant usage on schema public, auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${a}'), ('${b}');
  `);
  await setup();
});
beforeEach(async () => { await db.exec("begin"); });
afterEach(async () => { await db.exec("rollback"); });
afterAll(async () => { await db.close(); vi.useRealTimers(); });

async function authenticate(user: string) {
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user]);
}

async function entry(received: number | null, source = "manual") {
  const result = await db.query<{id: string}>(`insert into entries
    (sent_on, baht_paid, kyat_promised, kyat_received, source)
    values ('2026-11-26', 10, 1432, $1, $2) returning id`, [received, source]);
  return result.rows[0].id;
}
function share(id: string, broker = "broker-e") {
  return db.query("select share_rate($1,$2)", [id, broker]);
}

for (const role of ["anon", "authenticated"]) {
  it.each(["public.community_reports", "private.community_secret"])(`blocks ${role} reads of %s`, async table => {
    await db.exec(`set role ${role}`);
    await expect(db.query(`select * from ${table}`)).rejects.toMatchObject({ code: "42501" });
  });
}

it("refuses anonymous sharing", async () => {
  await db.exec("set role anon");
  await expect(share(a)).rejects.toMatchObject({ code: "42501" });
});

it("requires a worker identity even with the authenticated role", async () => {
  await db.exec("set role authenticated");
  await expect(share(a)).rejects.toThrow("Sign in to share a rate");
});

it("publishes only the qualifying seeded medians", async () => {
  await db.exec("set role anon");
  const result = await db.query("select broker_key, median_rate, workers, reports from community_rates() order by broker_key");
  expect(result.rows).toEqual([
    ["broker-a","146.2",12,21], ["broker-b","144.8",9,14], ["broker-c","141.5",6,9],
    ["broker-d","138.9",5,6], ["broker-e",null,4,4],
  ].map(([broker_key, median_rate, workers, reports]) => ({ broker_key, median_rate, workers, reports })));
});

it("derives reports from owned entries, replaces the same worker-week, and unlocks E", async () => {
  await authenticate(a);
  await share(await entry(null, "sample"));
  await db.exec("reset role");
  const read = () => db.query<Record<string, unknown>>("select * from community_reports where contributor_hash not like 'sample-%'");
  const first = (await read()).rows[0];
  expect(first).toEqual({
    id: expect.anything(), broker_key: "broker-e", contributor_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
    rate_got: "143.2", week_start: new Date("2026-11-23T00:00:00Z"), is_sample: true,
  });
  await authenticate(a);
  const next = await entry(1441);
  await share(next);
  expect((await db.query("select median_rate, workers, reports from community_rates() where broker_key='broker-e'")).rows)
    .toEqual([{ median_rate: "143.1", workers: 5, reports: 5 }]);
  await db.exec("reset role");
  expect((await read()).rows).toEqual([{ ...first, rate_got: "144.1", is_sample: false }]);
  await authenticate(a);
  await share(next, "broker-d");
  await db.exec("reset role");
  expect(new Set((await read()).rows.map(row => row.contributor_hash)).size).toBe(2);
});

it("keeps the median hidden when a fifth report comes from a returning worker", async () => {
  await db.exec(`insert into community_reports (broker_key, week_start, rate_got, contributor_hash, is_sample)
    values ('broker-e', date '2026-11-23', 143, 'sample-e-01', true)`);
  expect((await db.query("select median_rate, workers, reports from community_rates() where broker_key='broker-e'")).rows)
    .toEqual([{ median_rate: null, workers: 4, reports: 5 }]);
});

it("excludes an older worker-week from the threshold", async () => {
  await db.exec(`insert into community_reports (broker_key, week_start, rate_got, contributor_hash, is_sample)
    values ('broker-e', date '2026-10-26', 143, 'sample-expired', true)`);
  expect((await db.query("select median_rate, workers from community_rates() where broker_key='broker-e'")).rows)
    .toEqual([{ median_rate: null, workers: 4 }]);
});

it("rejects another worker's entry", async () => {
  await authenticate(a);
  const id = await entry(1450);
  await authenticate(b);
  await expect(share(id)).rejects.toThrow("Entry unavailable");
});

it.each([[0,"broker-e","Rate outside supported range"], [1450,"unknown","Unknown broker"]] as const)(
  "rejects invalid share (%s, %s)", async (received, broker, message) => {
    await authenticate(a);
    await expect(share(await entry(received), broker)).rejects.toThrow(message);
  });

it("preserves reports, broker count and secret on reinstall", async () => {
  const snapshot = () => db.query<{ reports: number; brokers: number; secret: string }>(`select (select count(*)::int from community_reports) reports,
    (select count(*)::int from community_brokers) brokers, secret from private.community_secret`);
  const initial = (await snapshot()).rows;
  await setup();
  const after = (await snapshot()).rows;
  expect(after).toHaveLength(1);
  expect(after[0].secret === initial[0].secret).toBe(true);
  expect([after[0].reports, after[0].brokers]).toEqual([54,5]);
});
