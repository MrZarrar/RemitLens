import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import en from "@/lib/i18n/en.json";
import { EntryDetails } from "./entry-details";
const entry = { id:"sample-id", source:"manual" as const, date:"2026-11-26",bahtPaid:1000,fee:10,kyatPromised:150000,kyatReceived:null,broker:"SAMPLE" };
it("offers receipt confirmation, editing and deletion for a saved pending entry", () => {
  const html=renderToStaticMarkup(createElement(EntryDetails,{entry,from:"this-visit",d:en,lang:"en",onClose:vi.fn(),onUpdate:vi.fn(),onDelete:vi.fn()}));
  expect(html).toContain('aria-labelledby="entry-title"');
  expect(html).toContain("Mark as received");
  expect(html).toContain("Edit entry");
  expect(html).toContain("Delete entry");
  expect(html).toContain("Awaiting receipt");
});
it("does not offer mutations for a readonly sample", () => {
  const html=renderToStaticMarkup(createElement(EntryDetails,{entry:{...entry,id:undefined},from:"this-visit",d:en,lang:"en",onClose:vi.fn(),onUpdate:vi.fn(),onDelete:vi.fn()}));
  expect(html).not.toContain("Delete entry");
  expect(html).not.toContain("Mark as received");
});
