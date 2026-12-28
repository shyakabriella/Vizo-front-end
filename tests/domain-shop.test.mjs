import assert from "node:assert/strict";
import test from "node:test";

import { mergeAnswers } from "../src/lib/domain-answers.ts";
import { abilitiesOf, lineOf, totals } from "../src/features/vizo-domains/customer/cart-lines.ts";
import { parseHistory } from "../src/lib/domain-searches.ts";
import { breadcrumbs, isActive } from "../src/features/vizo-domains/customer/workspace-nav.ts";
import { safeReturnPath } from "../src/features/vizo-domains/shared/purchase.ts";

const prices = { com: { first: 20701, renewal: 21000 }, rw: { first: 5, renewal: 5 } };
const sold = ["com", "net"];
const see = (name, answers, more = {}) => lineOf(name, { answers, checked: true, prices, sold, ...more });

test("a line is only ready with a free name, a sold ending and an approved price", () => {
  const free = { "a1.com": { status: "available" }, "a1.net": { status: "available" }, "a1.rw": { status: "available" } };
  assert.deepEqual(see("a1.com", free), { name: "a1.com", state: "ready", price: prices.com });
  assert.deepEqual(see("a1.net", free), { name: "a1.net", state: "no_price", price: null });
  assert.equal(see("a1.rw", free).state, "not_sold");
  assert.equal(see("a1.rw", free).price, null);
  assert.equal(see("a1.com", { "a1.com": { status: "taken" } }).state, "taken");
  assert.equal(see("a1.com", { "a1.com": { status: "unknown" } }).state, "unknown");
  assert.equal(see("a1.com", undefined).state, "unknown");
  assert.equal(see("a1.com", undefined, { checked: false }).state, "checking");
  assert.notEqual(see("a1.com", free, { sold: null }).state, "ready");
});

test("premium names are never offered at the normal price", () => {
  const answers = mergeAnswers([{ name: "gold.com", status: "available" }], { "gold.com": { available: true, tier: "premium", price: null } });
  assert.equal(see("gold.com", answers).state, "premium");
  assert.equal(see("gold.com", answers).price, null);
});

test("totals count only names that can be bought", () => {
  const lines = [see("a1.com", { "a1.com": { status: "available" } }), see("b1.net", { "b1.net": { status: "available" } }), see("c1.com", { "c1.com": { status: "taken" } })];
  assert.deepEqual(totals(lines), { count: 1, first: 20701, renewal: 21000 });
  assert.deepEqual(totals([]), { count: 0, first: 0, renewal: 0 });
});

test("search and orders have their own switch", () => {
  assert.deepEqual(abilitiesOf({ lookup_enabled: true, checkout: false }), { registrarSearch: true, order: false });
  assert.deepEqual(abilitiesOf({ lookup_enabled: false, checkout: false }), { registrarSearch: false, order: false });
});

test("search history drops anything that is not a name", () => {
  assert.deepEqual(parseHistory('["my-shop","my-shop","ab.com",5,"<b>x</b>","x/y"]'), ["my-shop", "ab.com"]);
  assert.deepEqual(parseHistory("not json"), []);
  assert.deepEqual(parseHistory(null), []);
  assert.equal(parseHistory(JSON.stringify(["aa", "bb", "cc", "dd", "ee", "ff"])).length, 5);
});

test("checkout is a page of the workspace", () => {
  assert.equal(safeReturnPath("/dashboard/domains/checkout"), "/dashboard/domains/checkout");
  assert.equal(safeReturnPath("/dashboard/domains/checkout?x=1"), "/dashboard/domains/checkout");
  assert.equal(isActive("/dashboard/domains/search", "/dashboard/domains/checkout"), true);
  assert.equal(breadcrumbs("/dashboard/domains/checkout", null).at(-1).label, "Checkout");
});
