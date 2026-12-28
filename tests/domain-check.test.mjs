import assert from "node:assert/strict";
import test from "node:test";

import { createLimiter, lookup, whoisStatus } from "../src/lib/domain-check.ts";
import { parseCart } from "../src/lib/domain-cart.ts";
import { mergeAnswers, priceOf } from "../src/lib/domain-answers.ts";
import { approvedPrices } from "../src/lib/domain-prices.ts";
import { completion, domainExtensions, knownEnding, matchingExtensions, similarNames, splitDomain } from "../src/lib/domain-names.ts";

test("unfinished typing is understood", () => {
  assert.deepEqual(splitDomain(" https://www.Ruship.co.rw/page "), { label: "ruship", ending: "co.rw", valid: true });
  assert.deepEqual(splitDomain("My Shop"), { label: "myshop", ending: null, valid: true });
  for (const bad of ["", "a", "-a.com", "../x", "x@y.com", "xn--abc.com", "caf\u00e9"]) assert.equal(splitDomain(bad).valid, false, bad);
  assert.equal(completion("ruship"), ".com");
  assert.equal(completion("ruship.c"), "om");
  assert.equal(completion("ruship.co."), "rw");
  assert.equal(completion("ruship.a"), "pp");
  assert.equal(completion("ruship.rw"), "");
  assert.equal(completion("ruship.zzz"), "");
  assert.deepEqual(matchingExtensions("o"), ["org", "online"]);
  assert.equal(matchingExtensions("rw")[0], "rw");
  assert.equal(matchingExtensions("rw").length, 12);
  assert.equal(knownEnding("zzz"), false);
  assert.ok(similarNames("ruship").includes("getruship.com"));
  assert.deepEqual(similarNames("a".repeat(63)), []);
});

test("only a clear registry answer is shown, and failures are not remembered", async () => {
  const reply = (status) => async () => new Response("{}", { status });
  assert.equal((await lookup("one.com", reply(200), 0)).status, "taken");
  assert.equal((await lookup("two.com", reply(404), 0)).status, "available");
  for (const status of [400, 403, 429, 500]) assert.equal((await lookup("three.com", reply(status), 0)).status, "unknown");
  assert.equal((await lookup("three.com", async () => { throw new Error("timeout"); }, 0)).status, "unknown");
  assert.equal((await lookup("three.com", reply(200), 0)).status, "taken");
  assert.equal((await lookup("two.com", reply(200), 30_000)).status, "available");
  assert.equal((await lookup("two.com", reply(200), 301_000)).status, "taken");
});

test("searches are limited for one visitor and for everyone", () => {
  const allowed = createLimiter(2, 3);
  assert.deepEqual([allowed("a", 0), allowed("a", 0), allowed("a", 0), allowed("b", 0), allowed("c", 0), allowed("a", 60_000)], [true, true, false, true, false, true]);
});

test("an unclear .rw answer is never shown as available", () => {
  assert.equal(whoisStatus("shop.rw", "Domain Name: shop.rw\r\nRegistry Domain ID: 1-CoCCA"), "taken");
  assert.equal(whoisStatus("shop.rw", "Domain Name: shop.rw\r\nThe queried object does not exist: No Object Found"), "available");
  assert.equal(whoisStatus("shop.rw", ""), "unknown");
  assert.equal(whoisStatus("shop.rw", "Domain Name: shop.rw\r\nRate limit exceeded"), "unknown");
});

test("only approved prices from the Vizo API are shown, and never a guess", async () => {
  const reply = (body, status = 200) => async () => new Response(JSON.stringify(body), { status });
  const row = { extension: "com", registration_rwf: 21700, regular_rwf: 21700, renewal_rwf: 23000, transfer_rwf: null, promotion_until: null };
  const list = (prices, currency = "RWF") => ({ data: { currency, prices } });
  assert.deepEqual(await approvedPrices(reply(list([row])), "https://api.example.test/api/"), { com: { first: 21700, renewal: 23000 } });
  assert.deepEqual(await approvedPrices(reply(list([{ ...row, registration_rwf: 0 }, { ...row, renewal_rwf: "1" }])), "https://api.example.test"), {});
  for (const bad of [reply(list([row], "USD")), reply({}, 503), reply(null), async () => { throw new Error("offline"); }]) assert.deepEqual(await approvedPrices(bad, "https://api.example.test"), {});
  assert.deepEqual(await approvedPrices(reply(list([row])), ""), {});
});

test("the registrar's answer wins over the public registries", () => {
  const registry = [{ name: "a.com", status: "available" }, { name: "a.net", status: "available" }, { name: "a.store", status: "taken" }];
  const found = mergeAnswers(registry, { "a.com": { available: false, price: null }, "a.net": { available: true, price: { registration_rwf: 5, renewal_rwf: 6 } }, "a.io": { available: true, price: null } });
  const list = { com: { first: 1, renewal: 1 }, net: { first: 2, renewal: 2 }, io: { first: 3, renewal: 3 } };
  assert.equal(found["a.com"].status, "taken");
  assert.deepEqual(priceOf("a.net", list, found["a.net"]), { first: 5, renewal: 6 });
  assert.equal(priceOf("a.io", list, found["a.io"]), null, "no price for this name means ask, not the list price");
  assert.equal(found["a.store"].status, "taken");
  assert.deepEqual(priceOf("a.com", list, mergeAnswers(registry, null)["a.com"]), { first: 1, renewal: 1 });
  assert.equal(priceOf("a.rw", list), null);
});

test("while the registrar search is open, only the registrar can call a name available", () => {
  const registry = [{ name: "a.com", status: "available" }, { name: "geta.com", status: "available" }, { name: "a.net", status: "taken" }, { name: "a.org", status: "unknown" }];
  const silent = mergeAnswers(registry, null, true);
  assert.deepEqual(silent["a.com"], { status: "unknown", price: null });
  assert.equal(silent["a.net"].status, "taken");
  assert.equal(silent["a.org"].status, "unknown");
  assert.ok(Object.values(silent).every((item) => item.status !== "available"));
  const answered = mergeAnswers(registry, { "a.com": { available: true, tier: "standard", price: null } });
  assert.equal(answered["a.com"].status, "available");
  assert.equal(answered["geta.com"].status, "unknown", "the registrar was not asked about this name");
  assert.equal(mergeAnswers(registry, null)["a.com"].status, "available", "the public registries still answer while the registrar search is closed");
});

test("a changed cart in the browser cannot add anything but real names", () => {
  assert.deepEqual(parseCart('["ruship.net","ruship.net","x","<b>.com","a.b.com",5,"RUSHIP.com"]'), ["ruship.net"]);
  for (const bad of [null, "", "{", "{}", "7"]) assert.deepEqual(parseCart(bad), []);
});
