import { expect, it } from "vitest";
import { changeBroker, suggestBroker } from "./broker-suggestion";
import { COMMUNITY_BROKERS } from "./sample-data";

it.each(["Brork A", "Borker A", "Ｂｏｒｋｅｒ　Ａ"])("suggests Broker A for %s among Brokers A–E", input => {
  expect(suggestBroker(input, COMMUNITY_BROKERS)).toEqual(COMMUNITY_BROKERS[0]);
});

it.each(["broker A", "  BROKER-A ", "Broker", "Borker", "Borker Z", "SAMPLE Market", "", "a".repeat(400)])(
  "suppresses exact, ambiguous, unrelated or unbounded input %s", input => {
    expect(suggestBroker(input, COMMUNITY_BROKERS)).toBeNull();
  },
);

it("supports canonically equivalent names and refuses a tie between public keys", () => {
  const catalogue = [{ key: "a", label: "SAMPLE Café" }, { key: "b", label: "SAMPLE Cafè" }];
  expect(suggestBroker("SAMPLE Cafe\u0301", catalogue)).toBeNull();
  expect(suggestBroker("SAMPLE Cafe", catalogue)).toBeNull();
  expect(suggestBroker("SAMPLE Cfaé", catalogue)).toEqual(catalogue[0]);
  const my = { key: "my", label: "နမူနာ ငွေလွှဲ" };
  expect(suggestBroker("နမူနာ ငွေလွှ", [my])).toEqual(my);
});

it("keeps sharing selection explicit and invalidates suggestion-derived keys on edits", () => {
  const initial = { nickname: "Borker A", selection: null };
  const accepted = changeBroker(initial, { type: "accept", label: "Broker A", key: "broker-a" });
  expect(accepted).toEqual({ nickname: "Broker A", selection: { key: "broker-a", via: "suggestion" } });
  expect(changeBroker(accepted, { type: "edit", nickname: "Private SAMPLE text" }))
    .toEqual({ nickname: "Private SAMPLE text", selection: null });

  const manual = changeBroker(initial, { type: "select", key: "broker-b" });
  expect(changeBroker(manual, { type: "edit", nickname: "Brork A" }))
    .toEqual({ nickname: "Brork A", selection: { key: "broker-b", via: "manual" } });
  expect(changeBroker(manual, { type: "accept", label: "Broker A" }))
    .toEqual({ nickname: "Broker A", selection: null });
});
