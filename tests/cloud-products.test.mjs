import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { cloudPrices, readCloudPrices } from "../src/lib/cloud-products.ts";

const small = { code: "small", name: "Small", region: "EU", cpu: 4, ram_gb: 8, disk_gb: 100, monthly_rwf: 14000 };
const answer = (products, extra = {}) => ({ data: { currency: "RWF", vat_included: false, products, ...extra } });

test("the page shows the price from the site", () => {
  assert.deepEqual(readCloudPrices(answer([small])), { open: false, vatIncluded: false, products: [{ code: "small", name: "Small", region: "EU", cpu: 4, ramGb: 8, diskGb: 100, monthly: 14000 }] });
  assert.equal(readCloudPrices(answer([small], { vat_included: true })).vatIncluded, true);
});

test("a broken answer never becomes a price", async () => {
  for (const body of [null, {}, answer(null), answer([small], { currency: "EUR" }), answer([{ ...small, monthly_rwf: 0 }]), answer([{ ...small, monthly_rwf: "14000" }])]) {
    assert.deepEqual(readCloudPrices(body).products, []);
  }
  assert.deepEqual((await cloudPrices(async () => { throw new Error("down"); }, "https://api.test")).products, []);
  assert.deepEqual((await cloudPrices(async () => new Response("", { status: 500 }), "https://api.test")).products, []);
});

test("ordering is offered only when the site says that it is open", () => {
  for (const open of [undefined, null, "true", 1, false]) assert.equal(readCloudPrices(answer([small], { open })).open, false);
  assert.equal(readCloudPrices(answer([small], { open: true })).open, true);
});

test("customers accept the terms version that the page shows", () => {
  const page = readFileSync(new URL("../src/app/(public)/cloud/terms/page.tsx", import.meta.url), "utf8");
  assert.match(page, /const version = "2026-12-30\.2"/);
});
