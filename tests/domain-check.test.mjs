import assert from "node:assert/strict";
import test from "node:test";

import { createLimiter, lookup, whoisStatus } from "../src/lib/domain-check.ts";
import { completion, knownEnding, matchingExtensions, similarNames, splitDomain } from "../src/lib/domain-names.ts";

test("unfinished typing is understood", () => {
  assert.deepEqual(splitDomain(" https://www.Ruship.co.rw/page "), { label: "ruship", ending: "co.rw", valid: true });
  assert.deepEqual(splitDomain("My Shop"), { label: "myshop", ending: null, valid: true });
  for (const bad of ["", "a", "-a.com", "../x", "x@y.com", "xn--abc.com", "caf\u00e9"]) assert.equal(splitDomain(bad).valid, false, bad);
  assert.equal(completion("ruship"), ".com");
  assert.equal(completion("ruship.c"), "om");
  assert.equal(completion("ruship.co."), "rw");
  assert.equal(completion("ruship.a"), "frica");
  assert.equal(completion("ruship.rw"), "");
  assert.equal(completion("ruship.xyz"), "");
  assert.deepEqual(matchingExtensions("o"), ["org", "online"]);
  assert.equal(matchingExtensions("rw")[0], "rw");
  assert.equal(matchingExtensions("rw").length, 8);
  assert.equal(knownEnding("xyz"), false);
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
