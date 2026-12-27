import assert from "node:assert/strict";
import test from "node:test";
import { color, contentSchema, formatPrice, imageUrl, ink, safeLink, templateKeys, visibleSections } from "../src/features/vizo-sites/content.ts";
import { templates } from "../src/features/vizo-sites/templates.ts";

const sampleItem = { public_id: "OFF-001", name: "Synthetic consultation", slug: "consultation", type: "service",
  is_available: true, pricing_type: "fixed", price: "15000.00" };

function fixture(key) {
  return {
    schema_version: 1, preview: true,
    website: { public_id: "WEB-001", slug: "fixture", template_key: key, template_name: key, status: "draft" },
    business: { public_id: "BUS-001", name: "Synthetic fixture", currency: "RWF", description: "Test only" },
    branding: { primary_color: "#202020", secondary_color: "#808080" },
    navigation: ["home", "services", "gallery", "about", "contact"], primary_action: "services",
    catalog: { allowed_types: ["service"], offerings: [sampleItem], categories: [] },
    gallery: [], locations: [], faqs: [], contact: {}, social_links: [], capabilities: [],
  };
}

test("all ten template keys have distinct layout configurations", () => {
  assert.deepEqual(Object.keys(templates), templateKeys);
  assert.equal(new Set(Object.values(templates).map((value) => value.layout)).size, 10);
  for (const key of templateKeys) assert.equal(contentSchema.parse(fixture(key)).website.template_key, key);
});
test("rejects unknown schemas, unsupported templates and malformed nested content", () => {
  assert.equal(contentSchema.safeParse(fixture("unknown")).success, false);
  assert.equal(contentSchema.safeParse({ ...fixture("general"), schema_version: 2 }).success, false);
  assert.equal(contentSchema.safeParse({ ...fixture("general"), gallery: [{ url: 12 }] }).success, false);
});
test("handles submitted and approved snapshots without preview flags", () => {
  const snapshot = fixture("beauty");
  delete snapshot.preview;
  delete snapshot.website.status;
  snapshot.social_links = {};
  assert.equal(contentSchema.parse(snapshot).preview, undefined);
});
test("preserves visible order, hides unconfigured sections and omits empty gallery", () => {
  const values = contentSchema.parse(fixture("general"));
  assert.deepEqual(visibleSections(values, false), ["home", "services", "about", "contact"]);
  values.navigation = ["home","about","gallery","contact"];
  assert.deepEqual(visibleSections(values, true), ["home","about","gallery","contact"]);
});
test("formats real RWF prices and handles all supported pricing modes", () => {
  assert.match(formatPrice(sampleItem, "RWF", "en-RW"), /RWF.*15,000/);
  assert.match(formatPrice({ ...sampleItem, pricing_type: "from", price_min: "1200" }, "RWF", "en"), /^From .*1,200/);
  assert.match(formatPrice({ ...sampleItem, pricing_type: "range", price_min: "11", price_max: "31" }, "RWF", "en"), /11.*31/);
  assert.equal(formatPrice({ ...sampleItem, pricing_type: "free" }, "RWF", "en"), "Free");
  assert.equal(formatPrice({ ...sampleItem, pricing_type: "contact" }, "RWF", "en"), "Contact for price");
  for (const price of [null, undefined, "", "-", "n/a"]) assert.equal(formatPrice({ ...sampleItem, price }, "RWF", "en"), null);
});
test("rejects unsafe links and restricts images to exact tenant and storage origin", () => {
  for (const url of ["javascript:alert(1)", "data:image/svg+xml,test", "//evil.test/", "http://example.test", "https://a:b@example.test/"]) {
    assert.equal(safeLink(url), null);
  }
  const api = "https://app.example.test/api";
  const image = "https://app.example.test/storage/businesses/BUS-001/media/test.png";
  assert.equal(imageUrl(image, "BUS-001", api), image);
  for (const url of [image+"?token=abc", image.replace("BUS-001", "BUS-002"), image.replace("BUS-001", "bus-001"),
    image.replace(".png", ".svg"), image.replace("app.example.test", "other.test"), image.replace("/media/", "/private/")]) {
    assert.equal(imageUrl(url, "BUS-001", api), null);
  }
});
test("validates brand colors and assigns contrasting button text", () => {
  assert.equal(color("red; background: url(x)", "#ffffff"), "#ffffff");
  assert.equal(ink("#ffffff"), "#000");
  assert.equal(ink("#000000"), "#fff");
});
