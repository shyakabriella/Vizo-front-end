import assert from "node:assert/strict";
import test from "node:test";

import { createLimiter, domainNames, lookup, whoisStatus } from "../src/lib/domain-check.ts";

test("typed names become safe lookups with the typed ending first", () => {
  assert.equal(domainNames("ruship.com")[0], "ruship.com");
  assert.equal(domainNames(" https://www.Ruship.co.rw/page ")[0], "ruship.co.rw");
  assert.equal(domainNames("My Shop")[0], "myshop.com");
  assert.equal(new Set(domainNames("ruship.net")).size, 8);
  for (const bad of ["", "a", "-a.com", "a b.com", "shop.xyz", "a.b.com", "shop.constructor", "../x", "x@y.com", "xn--abc.com", "shop.com:80"]) assert.equal(domainNames(bad), null, bad);
});

test("only a clear registry answer is shown, and failures are not remembered", async () => {
  const reply = (status) => async () => new Response("{}", { status });
  assert.equal((await lookup("one.com", reply(200), 0)).status, "taken");
  assert.equal((await lookup("two.com", reply(404), 0)).status, "available");
  for (const status of [400, 403, 429, 500]) assert.equal((await lookup("three.com", reply(status), 0)).status, "unknown");
  assert.equal((await lookup("three.com", async () => { throw new Error("timeout"); }, 0)).status, "unknown");
  assert.equal((await lookup("three.com", reply(200), 0)).status, "taken");
  assert.equal((await lookup("two.com", reply(200), 30_000)).status, "available");
  assert.equal((await lookup("two.com", reply(200), 61_000)).status, "taken");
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
