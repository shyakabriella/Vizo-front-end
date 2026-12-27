import assert from "node:assert/strict";
import test from "node:test";
import { pageProjection, resolvePage } from "../src/features/vizo-sites/pages-contract.ts";

const home = { id: "01KBKGA3C4F2Q6HV7D8WX9EMTN", type: "home", path: "/", title: "Home",
  required: true, archived: false, show_in_navigation: true, sections: [] };
const team = { ...home, id: "01KBKGA3C4F2Q6HV7D8WX9EMTP", type: "custom", path: "/team", required: false, title: "Team" };
const input = { schema_version: 1, mode: "multi-page", pages: [home, team], header: [], footer: [],
  offering_routes: { "/rooms/deluxe": "OFF-0123456789" }, redirects: { "/our-team": team.id } };
test("page resolution keeps old paths bound to stable active page identifiers", () => {
  const snapshot = pageProjection.parse(input);
  assert.deepEqual(resolvePage(snapshot, "/our-team"), { page: team });
  assert.deepEqual(resolvePage(snapshot, "/rooms/deluxe"), { id: "OFF-0123456789" });
  assert.equal(resolvePage(snapshot, "/not-found"), null);
  assert.equal(resolvePage(snapshot, "/%252e%252e"), null);
  assert.equal(resolvePage({ ...snapshot, pages: [home, { ...team, archived: true }] }, "/our-team"), null);
});
test("projection rejects invalid versions, duplicate routes, and unsafe links", () => {
  for (const bad of [
    { ...input, schema_version: 2 },
    { ...input, pages: [home, { ...team, path: "/" }] },
    { ...input, header: [{ label: "Unsafe", url: "javascript:alert(1)" }] },
    { ...input, footer: [{ label: "Credentials", url: "https://user:pass@example.com/" }] },
    { ...input, offering_routes: { "/../deluxe": "OFF-0123456789" } },
  ]) assert.equal(pageProjection.safeParse(bad).success, false);
});
