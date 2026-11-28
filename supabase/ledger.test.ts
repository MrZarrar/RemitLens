import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

const db = new PGlite();
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
async function setup() {
  for (const file of ["migrations/20261126120000_ledger.sql", "migrations/20261126180000_community.sql", "seed.sql"]) {
    await db.exec(await readFile(new URL(file, import.meta.url), "utf8"));
  }
}
async function authenticate(user: string) {
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
}

beforeAll(async () => {
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon;
    create role authenticated;
    grant usage on schema public, auth to anon, authenticated;
    insert into auth.users values ('${a}'), ('${b}');
  `);
  await setup();
});
beforeEach(async () => { await db.exec("reset role"); });
afterAll(async () => { await db.close(); });

it("can reapply the migration and seed without duplicating rates", async () => {
  expect((await db.query("select * from rates")).rows).toHaveLength(8);
  await setup();
  expect((await db.query("select * from rates")).rows).toHaveLength(8);
});

it("grants anonymous readers access only to rates", async () => {
  await db.exec("set role anon");
  expect((await db.query("select * from rates")).rows).toHaveLength(8);
  await expect(db.query("select * from entries")).rejects.toMatchObject({ code: "42501" });
  await expect(db.query("delete from rates")).rejects.toMatchObject({ code: "42501" });
});

it("defaults ownership and isolates each worker's reads and writes", async () => {
  await authenticate(a);
  const inserted = await db.query("insert into entries (sent_on, baht_paid, kyat_received) values (current_date,1,0) returning user_id");
  expect(inserted.rows).toEqual([{ user_id: a }]);
  await authenticate(b);
  expect((await db.query("select * from entries")).rows).toEqual([]);
  expect((await db.query("update entries set baht_paid=2 returning id")).rows).toEqual([]);
  expect((await db.query("delete from entries returning id")).rows).toEqual([]);
  await expect(db.query("insert into entries (user_id,sent_on,baht_paid,kyat_received) values ($1,current_date,1,0)", [a]))
    .rejects.toMatchObject({ code: "42501" });
  await expect(db.query("truncate rates")).rejects.toMatchObject({ code: "42501" });
});

it.each([
  [0, 1, null], [1, null, null], [1, 1, "x".repeat(41)],
])("rejects invalid principal, missing payout or long alias (%s, %s, %s)", async (baht, received, alias) => {
  await authenticate(a);
  await expect(db.query("insert into entries (sent_on,baht_paid,kyat_received,broker_alias) values (current_date,$1,$2,$3)", [baht, received, alias]))
    .rejects.toMatchObject({ code: "23514" });
});
