import assert from "node:assert/strict";
import test from "node:test";

import { publicPlans, readPlans, rwf, yearlySaving } from "../src/lib/public-plans.ts";

const plan = { slug: "starter", name: "Starter", pricing: { monthly: "15000.00", yearly: "150000.00", currency: "RWF" }, trial_days: 14, selling_points: ["3 locations"], is_featured: true };

test("the price list uses exactly what the administrator saved", () => {
  const [saved] = readPlans({ data: [plan] });
  assert.equal(saved.monthly, 15000);
  assert.deepEqual(saved.points, ["3 locations"]);
  assert.equal(rwf(saved.monthly), "RWF 15,000");
  assert.equal(yearlySaving(saved), 16);
  assert.equal(yearlySaving({ monthly: 0, yearly: 0 }), 0);
});

test("a broken answer or another currency never becomes a price", async () => {
  assert.deepEqual(readPlans(null), []);
  assert.deepEqual(readPlans({ data: [{ ...plan, pricing: { ...plan.pricing, currency: "USD" } }] }), []);
  assert.deepEqual(await publicPlans(async () => { throw new Error("down"); }, "https://api.test"), []);
  assert.deepEqual(await publicPlans(async () => new Response("", { status: 500 }), "https://api.test"), []);
});
