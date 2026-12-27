import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { contrastWarnings, designOptions, designSchema, designerSchema } from "../src/features/vizo-sites/design-contract.ts";

const contract = designerSchema.parse(JSON.parse(await readFile(process.env.VIZO_DESIGN_FIXTURE, "utf8")));

test("Laravel and the renderer agree on the full design option contract", () => {
  assert.deepEqual(contract.options, designOptions);
  assert.equal(contract.options.typography.length, 8);
  assert.equal(Object.keys(contract.builtin_presets).length, 6);
  for (const settings of [contract.defaults, ...Object.values(contract.builtin_presets)]) {
    assert.equal(designSchema.safeParse(settings).success, true);
    assert.deepEqual(contrastWarnings(settings), []);
  }
});

test("rejects unknown version, protected keys, CSS injection, HTML, and out-of-range crops", () => {
  for (const replacement of [
    { version: 2 }, { status: "published" }, { heading: "<script>" }, { heading_font: "url(example)" },
    { focal_x: 101 }, { focal_y: -1 }, { colors: { ...contract.defaults.colors, body: "red;background:red" } },
    { image_id: "../../secret" }, { section: "unsupported" },
  ]) assert.equal(designSchema.safeParse({ ...contract.defaults, ...replacement }).success, false);
});

test("reports invalid foreground and background contrast", () => {
  const values = { ...contract.defaults, colors: { ...contract.defaults.colors, heading: "#FFFFFF" } };
  assert.match(contrastWarnings(values).join(" "), /Heading on background is 1.00:1/);
});
