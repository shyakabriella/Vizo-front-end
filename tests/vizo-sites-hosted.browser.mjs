import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = await import(process.env.VIZO_PLAYWRIGHT_MODULE || "playwright");
const proof = process.env.VIZO_HOSTED_PROXY_SECRET;
assert.ok(proof?.length >= 32);
const nextPort = Number(process.env.VIZO_HOSTED_TEST_PORT || 39106);
const backendPort = Number(process.env.VIZO_HOSTED_FIXTURE_BACKEND_PORT || 39107);
const image = await readFile(process.env.VIZO_WEBP_FIXTURE);
const directory = process.env.VIZO_SCREENSHOTS;
await mkdir(directory, { recursive: true });

const mediaId = "01KBKGA3C4F2Q6HV7D8WX9EMTP";
const contactId = "01KBKGA3C4F2Q6HV7D8WX9EMTQ";
const catalogId = "01KBKGA3C4F2Q6HV7D8WX9EMTR";
const imageUrl = `/site-media/${mediaId}`;
const templates = {
  beauty: ["services", "service"], restaurant: ["menu", "menu_item"], hospitality: ["rooms", "room"],
  retail: ["products", "product"], healthcare: ["services", "service"], education: ["services", "service"],
  "real-estate": ["services", "service"], travel: ["experiences", "experience"], professional: ["services", "service"],
  general: ["services", "service"],
};

function fixture(template, multi) {
  const [section, type] = templates[template];
  const entry = (id, name, path, title, required) => ({
    id, type: name, path, title, required, archived: false, show_in_navigation: true,
    sections: [{ id, type: name, visible: true }],
  });
  const routes = { [`/${section}/sample`]: "OFF-SYNTHETIC0" };
  return {
    schema_version: multi ? 2 : 1,
    website_connect: {
      site_id: `SITE-CONNECT-${template}`,
      script_url: `https://www.api.vizomap.com/api/public/sites/SITE-CONNECT-${template}/connect.js`,
    },
    website: { public_id: "WEB-SYNTHETIC", slug: template, template_key: template, template_name: template },
    business: { public_id: "BUS-SYNTHETIC", name: `Hosted ${template}`, description: "Isolated fixture", currency: "RWF" },
    branding: { primary_color: "#264358", secondary_color: "#779991", cover_image: imageUrl },
    navigation: ["home", section, "contact"], primary_action: section,
    catalog: { allowed_types: [type], offerings: [{ public_id: "OFF-SYNTHETIC0", name: "Sample offering", slug: "sample", type,
      is_available: true, image_url: imageUrl, description: "Approved fixture details" }], categories: [] },
    gallery: [], locations: [], faqs: [], contact: { phone: "+250788000000" }, social_links: [], capabilities: [],
    ...(multi ? { pages: { schema_version: 1, mode: "multi-page",
      pages: [entry(mediaId, "home", "/", "Home", true), entry(contactId, "contact", "/contact", "Contact", true),
        entry(catalogId, section, `/${section}`, "Browse offerings", false)],
      header: [{ label: "Browse offerings", page_id: catalogId }, { label: "Contact", page_id: contactId }],
      footer: [], redirects: { "/previous-contact": contactId }, offering_routes: routes,
    } } : { offering_routes: routes }),
  };
}

let revoked = false;
const backend = createServer((incoming, response) => {
  const [name, mode] = (incoming.headers["x-vizo-hosted-host"] || "").split(".");
  if (!Object.hasOwn(templates, name) || revoked || !["single", "multi"].includes(mode)) {
    return response.writeHead(404).end();
  }
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(fixture(name, mode === "multi")));
});
const edge = createServer((incoming, response) => {
  const host = incoming.headers.host?.split(":")[0] ?? "";
  const path = new URL(incoming.url, "http://127.0.0.1").pathname;
  if (path === imageUrl) {
    return revoked || !Object.hasOwn(templates, host.split(".")[0])
      ? response.writeHead(404).end()
      : response.writeHead(200, { "Content-Type": "image/webp", "Cache-Control": "no-store" }).end(image);
  }
  if (/^\/(?:api|admin|dashboard|hosted-render)(?:\/|$)/.test(path)) {
    return response.writeHead(404).end();
  }

  const assets = path.startsWith("/_next/static/");
  const upstream = request({
    hostname: "127.0.0.1", port: nextPort, path: assets ? path : `/hosted-render${path === "/" ? "" : path}`,
    headers: assets ? {} : { "X-Vizo-Hosted-Proof": proof, "X-Vizo-Hosted-Host": host },
  }, (result) => {
    response.writeHead(result.statusCode, { ...result.headers, "Cache-Control": assets ? result.headers["cache-control"] ?? "no-store" : "no-store" });
    result.pipe(response);
  });
  upstream.on("error", () => response.writeHead(502).end());
  upstream.end();
});
await Promise.all([
  new Promise((resolve) => backend.listen(backendPort, "127.0.0.1", resolve)),
  new Promise((resolve) => edge.listen(0, "127.0.0.1", resolve)),
]);
const browser = await chromium.launch({
  executablePath: process.env.VIZO_CHROMIUM,
  args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP *.test 127.0.0.1"],
});
try {
  const page = await browser.newPage();
  const connectScriptRequests = [];
  await page.route("https://www.api.vizomap.com/api/public/sites/**/connect.js", async (route) => {
    connectScriptRequests.push(route.request().url());
    const siteId = route.request().url().match(/sites\/([^/]+)\/connect\.js$/)?.[1];
    await route.fulfill({ status: 200, contentType: "application/javascript", body: `window.vizoConnectFixtureLoaded = [...(window.vizoConnectFixtureLoaded || []), ${JSON.stringify(siteId)}];` });
  });
  const url = (name, mode = "single") => `http://${name}.${mode}.test:${edge.address().port}`;
  for (const [template, [section]] of Object.entries(templates)) {
    for (const width of [360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(url(template), { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      await page.waitForFunction((siteId) => window.vizoConnectFixtureLoaded?.includes(siteId), `SITE-CONNECT-${template}`);
      assert.equal(await page.locator('script[data-vizo-site-id]').count(), 1);
      assert.equal(await page.locator('script[data-vizo-site-id]').getAttribute('data-vizo-site-id'), `SITE-CONNECT-${template}`);
      await page.getByRole("heading", { name: `Hosted ${template}`, exact: true, level: 1 }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      if (width === 390) {
        await page.screenshot({ path: join(directory, `public-${template}-390.png`), fullPage: true });
        await page.getByRole("button", { name: "Menu" }).click();
        await page.locator(`nav[aria-label="Website"] a[href="/${section}"]`).click();
        await page.waitForURL(`**/${section}`);
        await page.getByRole("link", { name: "Sample offering" }).click();
        await page.waitForURL(`**/${section}/sample`);
        assert.equal((await page.reload()).status(), 200);
        await page.getByRole("heading", { name: "Sample offering", level: 1 }).waitFor();
      }
    }
  }
  assert.ok(connectScriptRequests.every((requestUrl) => /SITE-CONNECT-[a-z-]+\/connect\.js$/.test(requestUrl)));

  const multi = url("restaurant", "multi");
  await page.goto(multi);
  await page.goto(`${multi}/_vizo-checkout`);
  assert.equal(await page.locator('script[data-vizo-site-id]').count(), 0);
  await page.goto(multi);
  await page.getByRole("link", { name: "Browse offerings" }).click();
  await page.waitForURL("**/menu");
  await page.getByRole("link", { name: "Sample offering" }).click();
  await page.waitForURL("**/menu/sample");
  assert.equal((await page.reload()).status(), 200);
  await page.screenshot({ path: join(directory, "public-multi-offering.png") });
  await page.goto(`${multi}/previous-contact`);
  await page.waitForURL("**/contact");
  for (const suffix of ["/draft", "/dashboard", "/admin", "/api/me", "/hosted-render"]) {
    assert.equal((await page.goto(multi + suffix)).status(), 404);
  }
  for (const host of ["unknown", "draft", "suspended"]) {
    assert.equal((await page.goto(url(host))).status(), 404);
  }
  assert.equal((await page.goto(`http://127.0.0.1:${nextPort}/hosted-render/`)).status(), 404);
  await page.goto(multi);
  assert.equal(await page.evaluate(async (path) => (await fetch(path)).status, imageUrl), 200);
  revoked = true;
  assert.equal(await page.evaluate(async (path) => (await fetch(path)).status, imageUrl), 404);
  assert.equal((await page.goto(multi)).status(), 404);
  console.log("Public browser fixtures passed on all ten templates at five widths.");
} finally {
  await browser.close();
  await Promise.all([backend, edge].map((server) => new Promise((resolve) => server.close(resolve))));
}
