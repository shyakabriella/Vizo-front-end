import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import { homeFaq } from "../src/config/home-faq.ts";
import { indexablePaths, publicPages } from "../src/config/public-pages.ts";
import { absoluteUrl, emailLink, phoneLink, vizo, whatsappLink } from "../src/config/vizo.ts";
import { businessSchema, businessSchemaType, offerCatalogSchema } from "../src/lib/seo/business-schema.ts";
import { llmsText } from "../src/lib/seo/llms.ts";
import { businessImage, pageMetadata, socialMetadata } from "../src/lib/seo/metadata.ts";
import { faqSchema, organizationId, organizationSchema, pageSchema, serializeSchema, websiteSchema } from "../src/lib/seo/schema.ts";

const listed = {
  id: "1", slug: "test-salon", name: "Test Salon", legal_name: null, business_type: "Salon and Spa", description: null,
  logo: null, cover_image: "https://cdn.example.com/a.jpg", email: null, phone: null, whatsapp: null, website: null,
  social_links: { tiktok: "https://www.tiktok.com/@test", x: "not a link" }, public_url: "https://www.vizomap.com/business/test-salon",
  locations: [
    { is_main: false, city: "Huye", opening_hours: [] },
    { is_main: true, city: "KIGALI", sector: "KIMIRONKO", country: "Rwanda", latitude: "-1.9", longitude: "30.1", google_maps_url: "https://maps.app.goo.gl/x",
      opening_hours: [{ day_of_week: 1, opens_at: "08:00:00", closes_at: "17:00:00", is_closed: false }, { day_of_week: 0, opens_at: null, closes_at: null, is_closed: true }] },
  ],
  offerings: [{ type: "service", slug: "cut", name: "Cut", price: "5000", currency: "RWF" }, { type: "menu_item", slug: "tea", name: "Tea", price: null, currency: "RWF" }],
};

test("structured data is valid JSON and cannot close its script element", () => {
  const text = serializeSchema([{ "@type": "Thing", name: "</script><script>alert(1)</script>", empty: undefined }]);
  assert.ok(!text.includes("<"));
  const data = JSON.parse(text);
  assert.equal(data["@graph"][0].name, "</script><script>alert(1)</script>");
  assert.ok(!("empty" in data["@graph"][0]));
});

test("the organization uses confirmed facts only", () => {
  const organization = JSON.parse(JSON.stringify(organizationSchema()));
  assert.equal(organization["@id"], "https://www.vizomap.com/#organization");
  assert.equal(organization["@type"], "Organization");
  assert.equal(organization.telephone, vizo.phone.href);
  assert.equal("legalName" in organization, Boolean(vizo.legalName));
  assert.equal("sameAs" in organization, vizo.socialProfiles.length > 0);
  assert.equal("streetAddress" in organization.address, false);
  assert.equal("aggregateRating" in organization, false);
  assert.deepEqual(websiteSchema().publisher, { "@id": organizationId });
});

test("contact links have the right format", () => {
  assert.match(phoneLink, /^tel:\+\d{10,15}$/);
  assert.equal(emailLink("Hi there"), `mailto:${vizo.email}?subject=Hi%20there`);
  assert.equal(whatsappLink(), `https://wa.me/${vizo.whatsapp.number}?text=Hello%20Vizo%2C%20I%20would%20like%20to%20know%20more%20about%20your%20services.`);
});

test("every public page has its own title, description, canonical and sharing tags", () => {
  const paths = indexablePaths(true);
  for (const field of ["title", "description"]) assert.equal(new Set(paths.map((path) => publicPages[path][field])).size, paths.length, field);
  for (const path of paths) {
    const metadata = pageMetadata(path);
    assert.equal(metadata.alternates.canonical, absoluteUrl(path));
    assert.equal(metadata.openGraph.url, absoluteUrl(path));
    assert.match(metadata.openGraph.images[0].url, /^https:\/\//);
    assert.ok(metadata.openGraph.images[0].alt && metadata.twitter.images[0].url);
    assert.equal(metadata.title.absolute.split("Vizo").length > 1, true, path);
    assert.ok(publicPages[path].description.length <= 165, path);
  }
  assert.ok(existsSync(new URL(`../public${vizo.socialImage.path}`, import.meta.url)));
  assert.ok(!indexablePaths(false).includes("/domains"));
});

test("breadcrumbs follow the page hierarchy", () => {
  const [page, crumbs] = pageSchema("/solutions/hotels");
  assert.equal(page.breadcrumb["@id"], crumbs["@id"]);
  assert.deepEqual(crumbs.itemListElement.map((item) => item.item), ["/", "/solutions", "/solutions/hotels"].map(absoluteUrl));
  assert.equal(pageSchema("/").length, 1);
  assert.equal(pageSchema("/about")[0]["@type"], "AboutPage");
  assert.equal(pageSchema("/contact")[0]["@type"], "ContactPage");
});

test("the FAQ data matches the questions and tells the truth about domains", () => {
  const items = homeFaq(true);
  assert.equal(items.length, 12);
  assert.deepEqual(faqSchema("/", items).mainEntity.map((item) => [item.name, item.acceptedAnswer.text]), items.map((item) => [item.question, item.answer]));
  assert.match(homeFaq(false).find((item) => item.question.includes("domain")).answer, /not open yet/);
});

test("business categories get a fitting type", () => {
  const cases = { Restaurant: "Restaurant", Hotel: "Hotel", "Salon and Spa": "BeautySalon", "Hair salon": "HairSalon", "Retail Store": "Store", Clinic: "MedicalClinic",
    "Travel Agency": "TravelAgency", "Real Estate": "RealEstateAgent", "Professional Service": "ProfessionalService", "Auto repair": "AutoRepair", "Other Business": "LocalBusiness" };
  for (const [name, type] of Object.entries(cases)) assert.equal(businessSchemaType(name), type, name);
  assert.deepEqual(businessSchemaType("School"), ["School", "LocalBusiness"]);
  assert.equal(businessSchemaType(null), "LocalBusiness");
});

test("a listed business is described with its own data and never with Vizo's contacts", () => {
  const schema = JSON.parse(JSON.stringify({ ...businessSchema(listed, "A salon."), catalog: offerCatalogSchema(listed) }));
  assert.equal(schema["@id"], "https://www.vizomap.com/business/test-salon#business");
  assert.equal(schema.address.addressLocality, "Kigali");
  assert.equal(schema.address.streetAddress, "Kimironko");
  assert.deepEqual(schema.sameAs, ["https://www.tiktok.com/@test"]);
  assert.equal(schema.openingHoursSpecification.length, 1);
  assert.equal(schema.geo.latitude, "-1.9");
  for (const missing of ["telephone", "email", "legalName", "logo", "aggregateRating"]) assert.ok(!(missing in schema), missing);
  for (const own of [vizo.email, vizo.phone.href, vizo.whatsapp.number]) assert.ok(!JSON.stringify(schema).includes(own));
  const [cut, tea] = schema.catalog.itemListElement;
  assert.deepEqual([cut.price, cut.priceCurrency, cut.itemOffered["@type"]], ["5000", "RWF", "Service"]);
  assert.deepEqual([tea.price, tea.priceCurrency, tea.itemOffered["@type"]], [undefined, undefined, "MenuItem"]);
});

test("sharing tags use the business image, or the Vizo card when there is none", () => {
  const input = { title: "T", description: "D", url: listed.public_url };
  assert.equal(socialMetadata({ ...input, image: businessImage(listed, null, listed.cover_image) }).openGraph.images[0].url, listed.cover_image);
  assert.equal(socialMetadata({ ...input, image: businessImage(listed, null, "/relative.png") }).openGraph.images[0].url, absoluteUrl(vizo.socialImage.path));
});

test("llms.txt has the contacts, real pages and current availability", () => {
  const text = llmsText(true);
  for (const part of ["# Vizo\n", vizo.phone.label, vizo.email, absoluteUrl("/privacy"), absoluteUrl("/terms"), absoluteUrl("/business"), "not open to the public yet"]) assert.ok(text.includes(part), part);
  for (const url of text.match(/https:\/\/www\.vizomap\.com[^\s),]*/g)) {
    const path = url.slice(vizo.url.length);
    assert.ok(path in publicPages || path === "/register", url);
  }
  assert.ok(!llmsText(false).includes(`${vizo.url}/domains)`));
});
