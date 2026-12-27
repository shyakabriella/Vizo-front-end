import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = await import(process.env.VIZO_PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.VIZO_TEST_ORIGIN;
assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d+$/);
const output = process.env.VIZO_SCREENSHOTS;
assert.ok(output);
await mkdir(output, { recursive: true, mode: 0o700 });
const apiHost = "https://www.api.vizomap.com";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACoAAAAcCAIAAACYgrq8AAAA1ElEQVR4nGNUcg9kGDjANIB2D7z1LDQy93qNFTJXs+UYVmU08T2a3VhFaGU9LpuwilPZelx245Id2Sl/6FgvpiY5YNZD7CboAlz5G5csUdaT5G9cLsAqTth6NLuJcQqmTbjcxIi/xsNl2atbzwk6ghiAz/d4PEqtZIjTelqkc6KsF1OTJMZuqriPxclGBZl/5dVX4jWLqUnqiHFTYj2K70mymyoAYT15dlPoYibKTaFELxOF+il0ARP94xsZsFCYdOHgyquvZBhFtfqePG8MneYGLQAAtnM61vg10AEAAAAASUVORK5CYII=", "base64");
const families = {
  beauty: ["services", "service"], restaurant: ["menu", "menu_item"],
  hospitality: ["rooms", "room"], retail: ["products", "product"],
  healthcare: ["services", "service"], education: ["services", "service"],
  "real-estate": ["services", "service"], travel: ["experiences", "experience"],
  professional: ["services", "service"], general: ["services", "service"],
};
const business = "BUS-SYNTHETIC";
const website = "WEB-SYNTHETIC";
const advanced = process.env.VIZO_DESIGN_FIXTURE
  ? JSON.parse(await readFile(process.env.VIZO_DESIGN_FIXTURE, "utf8")) : undefined;
const optimizedImage = advanced ? await readFile(process.env.VIZO_WEBP_FIXTURE) : null;
const assetId = "MED-0123456789";
const versionId = "01KBKGA3C4F2Q6HV7D8WX9EMTN";
const privatePath = `/api/businesses/${business}/website/media/`;
function advancedDesign(key) {
  const index = Object.keys(families).indexOf(key);
  const preset = Object.values(advanced.builtin_presets)[index % 6];
  const options = advanced.options;
  return { ...preset,
    header: options.header[index % options.header.length], hero: options.hero[index % options.hero.length],
    footer: options.footer[index % options.footer.length], button: options.button[index % options.button.length],
    card: options.card[index % options.card.length], typography: options.typography[index % options.typography.length],
    section: options.section[index % options.section.length], gallery: options.gallery[index % options.gallery.length],
    focal_x: 30, focal_y: 65,
  };
}

const revisionId = "01kbkga3c4f2q6hv7d8wx9emtn";
function fixture(key, status = "draft") {
  const [section, type] = families[key];
  const photo = `${apiHost}/storage/businesses/${business}/media/synthetic.png`;
  return { schema_version: 1, preview: true,
    ...(advanced ? { design: advancedDesign(key), media_assets: { [photo]: assetId } } : {}),
    website: { public_id: website, slug: "synthetic", template_key: key, template_name: key, status },
    business: { public_id: business, name: `Synthetic ${key}`, description: "Isolated browser fixture.", type: key, currency: "RWF" },
    branding: { primary_color: "#264358", secondary_color: "#779991", cover_image: photo },
    navigation: ["home", section, "about", "gallery", "contact"], primary_action: section,
    catalog: { allowed_types: [type], offerings: [{ public_id: "OFF-SYNTHETIC", name: `Synthetic ${type}`,
      slug: "synthetic-offering", type, is_available: true, pricing_type: "fixed", price: "15000", image_url: photo }], categories: [] },
    gallery: [{ public_id: "MED-SYNTHETIC1", url: photo, name: "Synthetic image" }],
    locations: [], faqs: [], contact: { phone: "+250788000000" }, social_links: [], capabilities: [] };
}

const testPages = process.env.VIZO_TEST_PAGES === "1";
const homeId = "01KBKGA3C4F2Q6HV7D8WX9EMTP";
const contactId = "01KBKGA3C4F2Q6HV7D8WX9EMTQ";
const catalogId = "01KBKGA3C4F2Q6HV7D8WX9EMTR";
let ownerState = null;
let multi = false;
function pageFixture(key, state = ownerState) {
  const [section] = families[key];
  const entry = (id, type, path, title, required) => ({ id, type, path, title, required, archived: false,
    show_in_navigation: true, sections: [{ id, type, visible: true }] });
  const pages = [entry(homeId, "home", "/", "Home", true), entry(contactId, "contact", "/contact", "Contact", true),
    entry(catalogId, section, `/${section}`, "Browse offerings", false)];
  const header = [{ label: "Home", page_id: homeId }, { label: "Explore", children: [
    { label: "Browse offerings", page_id: catalogId }, { label: "Contact", page_id: contactId },
  ] }];
  const footer = [{ label: "Contact", page_id: contactId }];
  return { schema_version: 1, mode: "multi-page", pages, header, footer,
    offering_routes: { [`/${section}/synthetic-offering`]: "OFF-SYNTHETIC0" }, ...(state ?? {}) };
}
function asMulti(content, key) {
  content.pages = pageFixture(key);
  content.catalog.offerings[0].public_id = "OFF-SYNTHETIC0";
  return content;
}

const browser = await chromium.launch({ executablePath: process.env.VIZO_CHROMIUM, args: ["--no-sandbox"] });
try {
  const guest = await browser.newPage();
  const response = await guest.goto(`${origin}/dashboard/website/preview/${business}`);
  const headers = response.headers();
  assert.match(headers["cache-control"], /private.*no-store/);
  assert.equal(headers["x-robots-tag"], "noindex, nofollow");
  assert.equal(headers["x-frame-options"], "DENY");
  for (const path of ["/dashboard/website", "/admin/websites"]) {
    const response = await guest.request.get(origin + path);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["cache-control"], /private.*no-store/);
    assert.equal(response.headers()["x-robots-tag"], "noindex, nofollow");
  }
  await guest.waitForURL("**/login");
  assert.equal(await guest.getByRole("heading", { name: /Synthetic/ }).count(), 0);
  assert.equal((await guest.request.get(`${origin}/sites/synthetic`)).status(), 404);
  await guest.close();

  const context = await browser.newContext();
  await context.addInitScript(() => sessionStorage.setItem("vizo_auth_token", "synthetic-only-bearer"));
  let key = "beauty";
  let role = "business_owner";
  let reviewStatus = "pending_review";
  let allowLaunch = false;
  let approvalRequests = 0;
  let approvalId;
  let imageRequests = 0;
  let forbidden = false;
  let editingAllowed = true;
  let themeRequest;
  let missingImage = false;
  let editedDesign = null;
  let savedDesign;
  let reviewedImageRequests = 0;
  let customDomain;
  let brandingRequest;
  const domainDefaults = { primary_slot: null, hosting_ready: false, public_url: null, dns_verified_at: null,
    suspended_at: null, removed_at: null, tls_verified_at: null, certificate_expires_at: null, failure_code: null };
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.origin !== apiHost) return route.abort();
    const headers = { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
      "access-control-allow-headers": "authorization, content-type, accept" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (url.pathname.startsWith("/storage/")) {
      assert.equal(route.request().headers().authorization, undefined);
      imageRequests++;
      if (missingImage) return route.fulfill({ status: 404, headers });
      return route.fulfill({ body: png, contentType: "image/png", headers });
    }
    if (advanced && url.pathname.startsWith(privatePath)) {
      assert.equal(route.request().headers().authorization, "Bearer synthetic-only-bearer");
      imageRequests++;
      if (url.pathname.endsWith(versionId)) reviewedImageRequests++;
      if (missingImage) return route.fulfill({ status: 404, headers });
      return route.fulfill({ body: optimizedImage, contentType: "image/webp", headers });
    }
    const prefix = `/api/businesses/${business}/website`;
    const adminPath = `/api/admin/websites/${website}`;
    const current = multi ? asMulti(fixture(key, reviewStatus), key) : fixture(key, reviewStatus);
    const snapshot = structuredClone(current);
    snapshot.business.name = "Synthetic submitted revision";
    if (advanced) {
      snapshot.design.heading = "Exact reviewed design";
      snapshot.verified_media = { ["b".repeat(64)]: { id: versionId, sha256: "c".repeat(64), url: snapshot.branding.cover_image } };
      delete snapshot.media_assets;
    }
    delete snapshot.preview;
    if (multi) snapshot.schema_version = 2;
    delete snapshot.website.status;
    const rev = { public_id: revisionId, version_number: 1, schema_version: 1, integrity_valid: true,
      current_content_changed: false, submitted_at: "2026-12-03T08:00:00Z", content_hash: "a".repeat(64), snapshot };
    const detail = { public_id: website, business_public_id: business, business_name: current.business.name, slug: "synthetic",
      template_key: key, template_name: key, status: reviewStatus, publicly_accessible: false };
    const publication = { launch_enabled: allowLaunch, administrator_actions: reviewStatus === "pending_review"
      ? [{ action: "approve", requires_reason: false, requirements_met: allowLaunch, endpoint_enabled: true, blockers: allowLaunch ? [] : ["public_launch_disabled"] }] : [] };
    const revisions = { submitted_revision: reviewStatus === "pending_review" ? rev : null, approved_revision: reviewStatus === "published" ? rev : null };
    const ready = { checks: [], submission_blockers: [], publication_blockers: [], recommendations: [] };
    const emptyHistory = { history: [], pagination: { current_page: 1, last_page: 1, total: 0 } };
    let data;
    switch (url.pathname) {
      case "/api/me": data = { user: { id: 1, name: "Synthetic tester", email: "tester@example.test", roles: [role] } }; break;
      case "/api/businesses": data = [{ public_id: business, name: "Synthetic business" }]; break;
      case prefix: data = { website: { ...detail, status: "draft" } }; break;
      case prefix + "/domains":
        if (route.request().method() === "POST") {
          assert.deepEqual(route.request().postDataJSON(), { hostname: "www.customer.rw" });
          customDomain = { ...domainDefaults, public_id: contactId, hostname: "www.customer.rw", platform_slot: null,
            ownership_verified_at: null, verification_record: {
              type: "TXT", name: "_vizo-site.www.customer.rw", value: "vizo-site=fixture", expires_at: "2030-01-01",
            } };
        }
        return route.fulfill({ json: { website_status: "draft", launch_enabled: false, can_manage: true, domains: [
          { ...domainDefaults, public_id: homeId, hostname: "synthetic.vizomap.com", platform_slot: true, ownership_verified_at: null },
          ...(customDomain ? [customDomain] : []),
        ] }, headers });
      case prefix + `/domains/${contactId}/verify`:
        delete customDomain.verification_record;
        customDomain.ownership_verified_at = "2026-12-03T08:00:00Z";
        return route.fulfill({ json: customDomain, headers });
      case prefix + "/navigation": data = { can_edit: editingAllowed, available_sections: ["home", "about", "contact"],
        required_sections: ["home", "contact"], navigation: ["home", "about", "contact"], primary_action: "contact" }; break;
      case prefix + "/templates": data = { recommended_template_key: key,
        templates: [{ key, name: key, content_impact: { supported_offerings: 1, excluded_offerings: 0 } }] }; break;
      case prefix + "/readiness": data = { readiness: ready }; break;
      case prefix + "/publication": data = { publication: { launch_enabled: false, can_view_history: editingAllowed, owner_actions: [] } }; break;
      case prefix + "/publication/history": data = emptyHistory; break;
      case prefix + "/design":
        if (route.request().method() === "PATCH") {
          savedDesign = route.request().postDataJSON();
          editedDesign = savedDesign.design;
        }
        data = advanced ? { ...advanced, design: editedDesign, can_edit: editingAllowed } : {}; break;
      case prefix + "/theme": themeRequest = route.request().postDataJSON(); data = { website: { ...detail, status: "draft" } }; break;
      case prefix + "/branding":
        brandingRequest = route.request().postDataJSON(); data = { website: { ...detail, status: "draft" } }; break;
      case `/api/businesses/${business}/media`: data = { media: { items: advanced ? [{
        public_id: assetId, name: "Library image", mime_type: "image/png", is_active: true,
        url: `${apiHost}/storage/businesses/${business}/media/synthetic.png`, alt_text: "Fixture portrait",
      }] : [], pagination: { current_page: 1, last_page: 1, total: advanced ? 1 : 0 } } }; break;
      case prefix + "/pages":
      case prefix + "/pages/mode": {
        if (route.request().method() === "PATCH") {
          const input = route.request().postDataJSON();
          if (input.mode) {
            assert.equal(input.confirmed, true);
            multi = input.mode === "multi-page";
          } else {
            assert.equal(input.revision, "f".repeat(64));
            ownerState = { pages: input.pages, header: input.header, footer: input.footer };
          }
        }
        const workspace = pageFixture(key);
        data = { ...workspace, mode: multi ? "multi-page" : "single-page",
          pages: multi ? workspace.pages : [], can_convert: editingAllowed, revision: "f".repeat(64),
          proposed_pages: workspace.pages.map((item) => ({ ...item, sections: item.sections.map((entry) => entry.type) })),
          section_types: ["home", "contact", "text"], appearance_options: { spacing: ["compact", "standard", "spacious"] } };
        break;
      }
      case prefix + "/preview":
        if (forbidden) return route.fulfill({ status: 403, json: { message: "Forbidden" }, headers });
        data = multi ? asMulti(fixture(key), key) : fixture(key); break;
      case adminPath: data = { website: detail, business: { public_id: business, name: current.business.name, status: "published", suspended: false }, publication, ...revisions }; break;
      case adminPath + "/preview": data = { preview: snapshot, current_editable_preview: current, ...revisions }; break;
      case adminPath + "/readiness": data = { readiness: { checks: [], submission_blockers: [], publication_blockers: [], recommendations: [] } }; break;
      case adminPath + "/history": data = emptyHistory; break;
      case adminPath + "/approve":
        approvalRequests++;
        approvalId = route.request().postDataJSON().revision_public_id;
        return route.fulfill({ status: 409, json: { message: "Stale revision" }, headers });
      default: data = [];
    }
    return route.fulfill({ status: 200, json: { success: true, data }, headers });
  });

  const page = await context.newPage();
  const desktop = { width: 1440, height: 900 };
  for (const template of Object.keys(families)) {
    key = template;
    for (const width of [360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: desktop.height });
      await page.goto(`${origin}/dashboard/website/preview/${business}`);
      await page.getByRole("heading", { level: 1, name: `Synthetic ${template}`, exact: true }).waitFor();
      const site = page.locator("article[data-layout]");
      assert.equal(await site.locator("h4").filter({ hasText: "Synthetic" }).count(), 1);
      assert.match(await site.innerText(), /RWF.*15,000/);
      const expectedContactLinks = advanced && advancedDesign(template).footer !== "minimal" ? 2 : 1;
      assert.equal(await site.locator('a[href="tel:+250788000000"]').count(), expectedContactLinks);
      assert.ok(await site.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      if (advanced) {
        const design = advancedDesign(template);
        for (const variant of ["header", "hero", "footer", "button", "card", "section", "gallery"]) {
          assert.equal(await site.getAttribute(`data-${variant}`), design[variant]);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      }
      if (!advanced || advancedDesign(template).hero !== "centered") {
        await site.locator("#home img").first().waitFor({ state: "visible" });
      }
      const hero = await site.locator("#home").evaluate((element) => {
        const [copy, picture] = element.children;
        const bounds = element.getBoundingClientRect();
        return {
          width: bounds.width,
          copy: copy.getBoundingClientRect().width,
          picture: picture.getBoundingClientRect().width,
        };
      });
      assert.ok(hero.copy > hero.width * 0.4 && (advanced && advancedDesign(template).hero === "centered" || hero.picture > hero.width * 0.4), `Hero columns collapsed for ${template} at ${width}px`);
      if (width <= 390) {
        await site.getByRole("button", { name: "Menu" }).click();
        const menuLink = site.getByRole("navigation", { name: "Website", exact: true }).getByRole("link").nth(1);
        const href = await menuLink.getAttribute("href");
        await menuLink.click();
        assert.equal(await site.locator(href).count(), 1);
      }
      if (width === 390 || width === 1440) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForFunction(() => Array.from(document.querySelectorAll("article[data-layout] img")).some((image) => image.naturalWidth > 0));
        await page.screenshot({ path: join(output, `${template}-${width}.png`), fullPage: true });
      }
    }
  }
  assert.ok(imageRequests > 0);
  await page.goto(`${origin}/dashboard/website`);
  const tabs = page.getByRole("navigation", { name: "Website management tabs" });
  await page.getByRole("heading", { name: "Website overview" }).waitFor();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  await page.screenshot({ path: join(output, "owner-overview-1440.png"), fullPage: true });
  for (const [tab, panel] of [["Publication","Publication readiness"],["SEO","Search metadata"],["Media","Branding and gallery"],["Domains","Domains and hosting"]]) {
    await tabs.getByRole("link", { name: tab, exact: true }).click();
    await page.waitForURL(`**?tab=${tab.toLowerCase()}`);
    await page.getByRole("heading", { name: panel, exact: true }).waitFor();
    if (tab === "Media" && advanced) {
      await page.getByRole("img", { name: "Fixture portrait" }).waitFor();
      await page.getByLabel("Logo").selectOption(assetId);
      await page.getByRole("button", { name: "Save media selections" }).click();
      await page.getByRole("status").getByText("Website updated.").waitFor();
      assert.equal(brandingRequest.logo_media_id, assetId);
    }
  }
  await page.reload();
  await tabs.getByRole("link", { name: "Domains", exact: true }).and(page.locator('[aria-current="page"]')).waitFor();
  await page.getByRole("heading", { level: 1, name: /website$/ }).waitFor();
  const hosting = page.getByRole("region", { name: "Domains and hosting" });
  await hosting.getByRole("heading", { name: "synthetic.vizomap.com" }).waitFor();
  await hosting.getByLabel("Custom hostname").fill("www.customer.rw");
  await hosting.getByRole("button", { name: "Connect domain" }).click();
  await hosting.getByText("_vizo-site.www.customer.rw", { exact: true }).waitFor();
  await page.screenshot({ path: join(output, "owner-domain-challenge.png"), fullPage: false });
  await hosting.getByRole("button", { name: "Verify ownership" }).click();
  await hosting.getByRole("button", { name: "Check DNS connection" }).waitFor();
  assert.equal(await hosting.getByRole("link", { name: "Open public website" }).count(), 0);
  await tabs.getByRole("link", { name: "Design", exact: true }).click();
  await page.getByRole("heading", { name: "Template and theme" }).waitFor();
  await page.getByRole("button", { name: "Save theme" }).click();
  await page.getByRole("status").getByText("Website updated.").waitFor();
  assert.deepEqual(themeRequest, { primary_color: "#264358", secondary_color: "#779991" });
  if (advanced) {
    const designer = page.getByRole("region", { name: "Website designer" });
    await designer.getByText("Hero content and crop", { exact: true }).click();
    const heading = designer.locator("textarea").and(designer.getByLabel("Heading", { exact: true }));
    await heading.fill("A new hero title");
    await designer.getByRole("heading", { name: "A new hero title", exact: true }).waitFor();
    await designer.getByRole("button", { name: "Undo", exact: true }).click();
    await designer.getByRole("heading", { name: "Synthetic general", exact: true }).waitFor();
    await designer.getByRole("button", { name: "Redo", exact: true }).click();
    await designer.getByRole("heading", { name: "A new hero title", exact: true }).waitFor();
    await designer.getByLabel("Preview preset").selectOption("luxury");
    assert.equal(await designer.locator("article[data-layout]").getAttribute("data-hero"), "image");
    await designer.getByLabel("Preview preset").selectOption("");
    const guard = page.waitForEvent("dialog");
    const activate = page.getByRole("link", { name: "Open private preview" }).click();
    await (await guard).dismiss();
    await activate;
    assert.equal(page.url(), `${origin}/dashboard/website?tab=design`);
    const cancelTab = page.waitForEvent("dialog");
    const switchTab = tabs.getByRole("link", { name: "Overview" }).click();
    await (await cancelTab).dismiss();
    await switchTab;
    assert.equal(page.url(), `${origin}/dashboard/website?tab=design`);
    await designer.getByRole("button", { name: "Save design" }).click();
    await designer.getByText("Changes saved.").waitFor();
    assert.equal(savedDesign.action, "save");
    assert.equal(savedDesign.revision, advanced.revision);
    assert.equal(savedDesign.design.heading, "A new hero title");
    await page.screenshot({ path: join(output, "designer-1440.png"), fullPage: false });
  }

  if (testPages) {
    await page.goto(`${origin}/dashboard/website?tab=pages`);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Switch to multi-page" }).click();
    await page.getByRole("button", { name: "Add page", exact: true }).click();
    await page.getByLabel("Page title", { exact: true }).fill("Studio team");
    await page.getByLabel("Page path", { exact: true }).fill("/studio-team");
    await page.getByRole("button", { name: "Add section" }).click();
    await page.getByText("Text", { exact: true }).and(page.locator("summary")).click();
    await page.getByLabel("Section text", { exact: true }).fill("The studio team welcomes you.");
    await page.getByRole("heading", { name: "Studio team", exact: true }).waitFor();
    await page.getByText("The studio team welcomes you.", { exact: true }).and(page.locator("p")).waitFor();
    await tabs.getByRole("link", { name: "Navigation", exact: true }).click();
    await page.waitForURL("**?tab=navigation");
    const navEditor = page.getByRole("group", { name: "Navigation editor", exact: true });
    await navEditor.getByRole("button", { name: "Add menu link" }).first().click();
    const newMenuItem = navEditor.locator(":scope > div > details").last();

    await newMenuItem.locator(":scope > summary").click();

    assert.equal(
      await newMenuItem.getAttribute("open") !== null,
      true,
      "New navigation item must be expanded"
    );

    const linkType = newMenuItem.getByRole("combobox").first();

    await linkType.waitFor({ state: "visible" });
    await linkType.selectOption("dropdown");

    assert.equal(await linkType.inputValue(), "dropdown");

    await newMenuItem.getByRole("textbox").first().fill("Team and contact");
    await page.screenshot({ path: join(output, "page-editor-1440.png"), fullPage: false });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: join(output, "page-editor-390.png"), fullPage: true });
    await page.setViewportSize(desktop);
    await page.getByRole("button", { name: "Save pages and menus" }).click();
    await page.waitForResponse((response) => response.url().endsWith("/website/pages") && response.request().method() === "GET");
    assert.equal(ownerState.pages.at(-1).title, "Studio team");
    assert.equal(ownerState.pages.at(-1).sections[0].text, "The studio team welcomes you.");
    assert.equal(ownerState.header.at(-1).label, "Team and contact");
    await page.goto(`${origin}/dashboard/website/preview/${business}?page=%2Fstudio-team`);
    await page.getByRole("heading", { name: "Studio team", exact: true }).waitFor();
    await page.goto(`${origin}/dashboard/website/preview/${business}?page=%2Fdoes-not-exist`);
    await page.getByRole("heading", { name: "Page not found", exact: true }).waitFor();
    await page.getByRole("link", { name: "Return to home", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Synthetic general", exact: true }).waitFor();
    ownerState = null;
    for (const template of Object.keys(families)) {
      key = template;
      for (const width of [360, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`${origin}/dashboard/website/preview/${business}`);
        const site = page.locator("article[data-layout]");
        await site.getByRole("heading", { level: 1, name: `Synthetic ${template}`, exact: true }).waitFor();
        const mobile = await site.getByRole("button", { name: "Menu", exact: true }).isVisible();
        if (mobile) await site.getByRole("button", { name: "Menu", exact: true }).click();
        const menu = site.getByRole("navigation", { name: "Website", exact: true });
        await menu.getByText("Explore", { exact: true }).click();
        if (width === 390 || width === 1440) await page.screenshot({ path: join(output, `multi-${template}-${width}.png`), fullPage: true });
        await menu.getByRole("link", { name: "Browse offerings" }).click();
        await site.getByRole("heading", { level: 1, name: "Browse offerings" }).waitFor();
        const offeringName = `Synthetic ${families[template][1]}`;
        await site.getByRole("link", { name: offeringName, exact: true }).click();
        await site.getByRole("heading", { level: 1, name: offeringName, exact: true }).waitFor();
        assert.match(await site.innerText(), /RWF.*15,000/);
        assert.ok(await site.evaluate((element) => element.scrollWidth <= element.clientWidth + 1));
      }
    }
    await page.screenshot({ path: join(output, "offering-detail-1440.png"), fullPage: true });
  }
  await page.goto(`${origin}/dashboard/website/preview/${business}`);
  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  await page.waitForFunction(() => document.fullscreenElement !== null);
  await page.evaluate(() => document.exitFullscreen());
  await page.getByRole("button", { name: "Mobile", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "Mobile", exact: true }).getAttribute("aria-pressed"), "true");
  missingImage = true;
  await page.reload();
  await page.getByRole("heading", { level: 1, name: "Synthetic general", exact: true }).waitFor();
  if (advanced) await page.getByText("Image unavailable", { exact: true }).first().waitFor();
  assert.equal(await page.locator("#home img").count(), 0);
  await page.screenshot({ path: join(output, "missing-cover-mobile.png"), fullPage: false });
  missingImage = false;
  editingAllowed = false;
  await page.goto(`${origin}/dashboard/website`);
  await page.getByRole("link", { name: "Open private preview" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save theme" }).count(), 0);

  missingImage = true;
  await page.goto(`${origin}/dashboard/website/preview/${business}`);
  await page.getByRole("heading", { level: 1, name: "Synthetic general", exact: true }).waitFor();
  if (advanced) await page.getByText("Image unavailable", { exact: true }).first().waitFor();
  else await page.waitForFunction(() => document.querySelectorAll("article[data-layout] img[loading=eager]").length === 0);
  missingImage = false;
  forbidden = true;
  await page.goto(`${origin}/dashboard/website/preview/${business}`);
  await page.getByRole("alert").getByText(/cannot access/).waitFor();
  assert.equal(await page.locator("article[data-layout]").count(), 0);

  role = "super_admin";
  await page.goto(`${origin}/admin/websites/${website}`);
  await page.getByRole("heading", { name: advanced ? "Exact reviewed design" : "Synthetic submitted revision", exact: true }).waitFor();
  if (advanced) {
    await page.locator("article[data-layout] img").first().waitFor();
    assert.ok(reviewedImageRequests > 0);
    await page.screenshot({ path: join(output, "submitted-review-1440.png"), fullPage: false });
  } else assert.equal(await page.locator("article[data-layout] img").count(), 0);
  if (testPages) {
    const site = page.locator("article[data-layout]");
    await site.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Contact", exact: true }).click();
    await site.getByRole("heading", { level: 1, name: "Contact", exact: true }).waitFor();
    await page.screenshot({ path: join(output, "review-page-1440.png"), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: join(output, "review-page-390.png"), fullPage: true });
    await page.setViewportSize(desktop);
    await page.goto(`${origin}/admin/websites/${website}`);
    await page.getByRole("heading", { name: "Exact reviewed design", exact: true }).waitFor();
  }
  assert.ok(await page.getByRole("button", { name: "approve", exact: true }).isDisabled());
  allowLaunch = true;
  await page.getByRole("button", { name: "Reload review" }).click();
  await page.getByRole("button", { name: "approve", exact: true }).click();
  await page.getByRole("checkbox", { name: /I reviewed submitted revision/ }).check();
  await page.getByRole("button", { name: "Confirm approve" }).click();
  await page.getByRole("alert").getByText(/revision changed/).waitFor();
  assert.equal(approvalRequests, 1);
  assert.equal(approvalId, revisionId);

  reviewStatus = "published";
  if (advanced) missingImage = true;
  await page.getByRole("button", { name: "Reload review" }).click();
  await page.getByText("Private approved preview", { exact: true }).waitFor();
  if (advanced) await page.getByText("Image unavailable", { exact: true }).first().waitFor();
  assert.equal(await page.locator("article[data-layout] img").count(), 0);
  await context.close();
  console.log("Browser checks passed for 10 templates at 5 widths, guest and cross-tenant denial, launch gating, and submitted/approved revision review.");
} finally {
  await browser.close();
}
