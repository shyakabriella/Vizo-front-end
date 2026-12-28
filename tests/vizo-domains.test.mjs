import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";

import { parseAdminPath } from "../src/features/vizo-domains/admin/sections.ts";
import { contactPayload, contactSchema, emptyContact } from "../src/features/vizo-domains/customer/contact.ts";
import { emptyRecord, filterRecords, recordBody, recordInput, recordProblem, recordValue } from "../src/features/vizo-domains/customer/dns-record.ts";
import { emptyFilters, filterQuery, readFilters } from "../src/features/vizo-domains/customer/portfolio-filters.ts";
import { allowedSections, breadcrumbs, domainGroups, isActive, openDomain, workspaceGroups } from "../src/features/vizo-domains/customer/workspace-nav.ts";
import { byPopularity, normalizeSearch, searchLimit } from "../src/features/vizo-domains/customer/search.ts";
import { countryCodes, countryOptions } from "../src/features/vizo-domains/shared/countries.ts";
import { daysUntil, parseTime } from "../src/features/vizo-domains/shared/format.ts";
import { paymentPage } from "../src/features/vizo-domains/shared/payment.ts";
import { authPath, purchasePath, safeReturnPath } from "../src/features/vizo-domains/shared/purchase.ts";
import { addMarker, readMarkers, removeMarker } from "../src/features/vizo-domains/shared/recovery.ts";
import { connectionState, eventText, messageText, orderStage, orderSteps, shouldPoll } from "../src/features/vizo-domains/shared/status.ts";

const root = new URL("../", import.meta.url);
const feature = new URL("src/features/vizo-domains/", root);
const json = async (path) => JSON.parse(await readFile(new URL(path, root), "utf8"));
const validators = createRequire(import.meta.url)("../src/features/vizo-domains/generated-validators.cjs");
const registry = await json("src/features/vizo-domains/validation-registry.json");
const contract = await json("contracts/domains.openapi.json");
const quote = "11111111-1111-4111-8111-111111111111";
const response = (operation, value, status = "200") => validators[registry[operation].responses[status]](value);
const envelope = (data, pagination = null) => ({ data, error: null, meta: { version: 1, request_id: quote, pagination } });

function memory() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key), values };
}

test("contract and registry contain every browser operation exactly once", () => {
  const ids = Object.values(contract.paths).flatMap((item) => Object.values(item).map((operation) => operation.operationId));
  assert.equal(ids.length, 108);
  assert.equal(new Set(ids).size, 108);
  assert.deepEqual(Object.keys(registry).sort(), ids.filter((id) => id !== "post_api_domains_webhook").sort());
});

test("customer price responses reject any internal commercial field", () => {
  const price = { registration: 14400, fee: 50, discount: 10, tax: 2599, rwf: 17039, offer: { available: true, tier: "standard" } };
  const data = { id: quote, name: "shop.com", expires: "2027-01-01T00:00:00Z", years: 1, reserved: false, terms: "v1", terms_digest: "a".repeat(64), price };
  assert.equal(response("post_api_domains_quotes", envelope(data)), true);
  for (const field of ["base", "markup", "fx"]) assert.equal(response("post_api_domains_quotes", envelope({ ...data, price: { ...price, [field]: 1 } })), false);
  const found = (extra) => response("get_api_domains_search", envelope({ reserved: false, results: { "shop.com": { available: true, tier: "standard", ...extra } } }));
  const estimate = { registration_rwf: 17039, renewal_rwf: null };
  assert.equal(found({ price: estimate }), true);
  assert.equal(found({ price: null }), true);
  assert.equal(found({}), false);
  assert.equal(found({ price: estimate, cost: "10.00" }), false);
  assert.equal(found({ price: { ...estimate, markup: 1 } }), false);
});

test("eligible business responses accept only the minimal fields and require pagination", () => {
  const row = { id: 1, public_id: "BUS-1", name: "Shop" };
  const page = { total: 1, current_page: 1, per_page: 25, last_page: 1 };
  const check = (value, pagination = page) => response("get_api_my_domains_eligible_businesses", envelope(value, pagination));
  assert.equal(check([row]), true);
  assert.equal(check([{ ...row, owner_id: 5 }]), false);
  assert.equal(check([{ ...row, id: 0 }]), false);
  assert.equal(check([row], null), false);
});

test("recovery responses distinguish a missing order from an existing one", () => {
  const base = { id: quote, name: "shop.com", expires_at: "2026-12-27 10:00:00", purpose: "registration" };
  assert.equal(response("get_api_my_domains_quotes_quote", envelope({ ...base, order: null })), true);
  assert.equal(response("get_api_my_domains_quotes_quote", envelope({ ...base, order: { id: quote, rwf: 1, status: "pending", payment: "pending", registration: "pending" } })), true);
  assert.equal(response("get_api_my_domains_quotes_quote", envelope(base)), false);
});

test("search input follows backend rules and limits", () => {
  assert.equal(normalizeSearch("  My Shop "), "my-shop");
  assert.equal(normalizeSearch("Shop.COM"), "shop.com");
  assert.equal(normalizeSearch("a".repeat(63)), "a".repeat(63));
  for (const value of ["", ".com", "-shop", "shop-", "https://shop.com", "a.b.com", "shop.c", "a".repeat(64), "x".repeat(searchLimit + 1), "shop_1", "<b>", "ü.com"]) assert.equal(normalizeSearch(value), null, value);
});

test("contact rules cover extension requirements and registrar phone format", () => {
  const input = { ...emptyContact, first: "A", last: "B", email: "a@example.test", calling: "+250", phone: "788 123 456", country: "RW", state: "Kigali", city: "Kigali", postal: "0", address: "KN 1" };
  const open = contactSchema({ countries: [], companyRequired: false });
  assert.equal(contactPayload(open.parse(input)).phone, "+250.788123456");
  assert.equal("company" in contactPayload(open.parse(input)), false);
  assert.equal("calling" in contactPayload(open.parse(input)), false);
  assert.equal(contactPayload(open.parse({ ...input, phone: "0788 123 456", postal: "" })).phone, "+250.788123456");
  assert.equal(emptyContact.country, "RW");
  assert.equal(open.safeParse({ ...input, phone: "78812345" }).success, false);
  assert.equal(contactPayload(open.parse({ ...input, calling: "254", phone: "712345678" })).phone, "+254.712345678");
  assert.equal(contactSchema({ countries: ["KE"], companyRequired: false }).safeParse(input).success, false);
  assert.equal(contactSchema({ countries: [], companyRequired: true }).safeParse(input).success, false);
  for (const change of [{ phone: "12" }, { phone: "78812x456" }, { calling: "0" }, { country: "rw" }, { email: "nope" }, { first: "  " }]) assert.equal(open.safeParse({ ...input, ...change }).success, false, JSON.stringify(change));
});

test("country list matches the backend catalog", async () => {
  assert.equal(new Set(countryCodes).size, countryCodes.length);
  assert.equal(countryCodes.length, 249);
  assert.deepEqual(countryOptions(["RW"]).map((item) => item.code), ["RW"]);
});

test("recovery markers are scoped by account, expire and never keep extra data", () => {
  const storage = memory();
  const now = Date.now();
  addMarker(1, { quote, name: "shop.com", expires: now, at: now, email: "secret@example.test", contact: { phone: "1" } }, storage);
  assert.equal(readMarkers(1, storage).length, 1);
  assert.equal(readMarkers(2, storage).length, 0);
  assert.equal([...storage.values.values()].join().includes("secret"), false);
  addMarker(1, { quote, name: "shop.com", expires: now, at: now }, storage);
  assert.equal(readMarkers(1, storage).length, 1);
  assert.equal(readMarkers(1, storage, now + 25 * 3_600_000).length, 0);
  removeMarker(1, quote, storage);
  assert.equal(storage.values.size, 0);
  storage.setItem("vizo-domain-checkout:1", "{broken");
  assert.deepEqual(readMarkers(1, storage), []);
});

test("payment success is never presented as registration success", () => {
  const order = (status, payment, registration, extra = {}) => ({ status, payment, registration, connection: "none", purpose: "registration", ...extra });
  assert.equal(orderStage(order("processing", "paid", "pending")).key, "payment_verified");
  assert.equal(orderStage(order("processing", "paid", "submitted")).key, "registration_processing");
  assert.equal(orderStage(order("completed", "paid", "registered")).tone, "success");
  assert.equal(orderStage(order("completed", "pending", "registered")).key, "unknown");
  assert.equal(orderStage(order("manual_review", "paid", "unverified", { reason: "registrar_action_required" })).key, "registrar_action");
  assert.equal(orderSteps(order("processing", "paid", "submitted")).find((step) => step.label === "Registration confirmed").state, "current");
  assert.equal(connectionState("tls_required").tone, "warning");
  const connecting = orderSteps(order("completed", "paid", "registered", { connection: "tls_required" }));
  assert.deepEqual(connecting.slice(-3).map((step) => step.state), ["done", "done", "current"]);
});

test("every backend stage is known and polling stops at terminal states", async () => {
  const states = ["pending/pending/pending", "awaiting_payment/pending/pending", "expired/pending/pending", "failed/failed/pending", "processing/paid/pending", "processing/paid/submitted", "action_required/paid/held", "manual_review/paid/unverified", "manual_review/paid/failed", "completed/paid/registered", "manual_review/paid/manual_renewal", "completed/paid/renewed", "refunded/refunded/failed", "refunded/refunded/held"];
  const polling = states.filter((state) => {
    const [status, payment, registration] = state.split("/");
    const order = { status, payment, registration, connection: "none", purpose: "registration" };
    assert.notEqual(orderStage(order).key, "unknown", state);
    return shouldPoll(order);
  });
  assert.deepEqual(polling, ["awaiting_payment/pending/pending", "processing/paid/pending", "processing/paid/submitted", "manual_review/paid/manual_renewal"]);
});

test("DNS form protects managed names and detects conflicts", () => {
  const input = { ...emptyRecord, label: "user-shop", content: "203.0.113.5" };
  const check = (change, existing = [], editing = null) => recordProblem({ ...input, ...change }, "shop.com", existing, editing);
  assert.equal(check({}), null);
  for (const label of ["www", "@", "mail", "*", "*.shop", "a.b"]) assert.equal(check({ label }), null, label);
  for (const label of ["_vizo-site", "a._vizo-site", "_cf-custom-hostname", "", "-a", "a-", "a..b", "a b", "*a", "_dmarc"]) assert.ok(check({ label }), label);
  const root = { record_id: 9, name: "shop.com", type: "A", ttl: 300, content: "203.0.113.5" };
  assert.ok(check({ type: "CNAME", label: "@", content: "host.example.com" }));
  assert.equal(check({ label: "@", content: "203.0.113.6" }, [root]), null);
  assert.equal(check({ type: "MX", label: "@", content: "mail.example.com" }, [root]), null);
  assert.equal(check({ type: "TXT", label: "_dmarc", content: "v=DMARC1; p=none" }), null);
  assert.ok(check({ type: "CNAME", label: "www", content: "host.example.com" }, [{ ...root, name: "www.shop.com" }]));
  assert.ok(check({ label: "www" }, [{ ...root, name: "www.shop.com", type: "CNAME", content: "host.example.com" }]));
  assert.equal(recordInput(root, "shop.com").label, "@");
  const row = { record_id: 4, name: "user-shop.shop.com", type: "A", ttl: 300, content: "203.0.113.5" };
  assert.ok(check({}, [row]));
  assert.equal(check({}, [row], row), null);
  for (const change of [{ content: "999.1.1.1" }, { ttl: "10" }, { ttl: "1e3" }, { type: "MX", content: "mail.example.com", priority: "" }, { type: "CNAME", content: "user-shop.shop.com" }, { type: "SRV" }]) assert.ok(check(change), JSON.stringify(change));
  assert.deepEqual(recordInput(row, "shop.com").label, "user-shop");
  const srv = { ...input, type: "SRV", label: "_sip._tcp.user-a", content: "sip.example.com" };
  assert.equal(recordProblem(srv, "shop.com", [], null), null);
  assert.deepEqual(recordBody(srv), { label: "_sip._tcp.user-a", type: "SRV", content: "sip.example.com", ttl: 300, priority: 10, weight: 0, port: 443 });
  assert.equal(recordValue({ record_id: 1, name: "x", type: "MX", ttl: 300, content: "mail.example.com", priority: 5 }), "5 mail.example.com");
});

test("administrator routes accept only known sections and identifiers", () => {
  assert.deepEqual(parseAdminPath(), { section: "overview" });
  assert.deepEqual(parseAdminPath(["orders", quote]), { section: "orders", id: quote });
  assert.deepEqual(parseAdminPath(["orders", "pending"]), { section: "orders", id: "pending" });
  for (const path of [["portfolio", "pending"], ["constructor"], ["orders", "1"], ["portfolio", "0"], ["pricing", "1"], ["audit", "a", "b"], ["overview"]]) assert.equal(parseAdminPath(path), null, path.join("/"));
});

test("timestamps without a zone are read as UTC", () => {
  assert.equal(parseTime("2026-12-27 10:00:00"), Date.parse("2026-12-27T10:00:00Z"));
  assert.equal(parseTime("2026-12-27T12:00:00+02:00"), Date.parse("2026-12-27T10:00:00Z"));
  assert.ok(Number.isNaN(parseTime(null)));
  assert.equal(daysUntil("2026-12-29 10:00:00", Date.parse("2026-12-27T10:00:00Z")), 2);
});

test("domain source contains no unsafe rendering, stored contact data or provider secrets", async () => {
  const { readdir } = await import("node:fs/promises");
  for (const directory of ["customer/", "admin/", "shared/"]) {
    for (const name of await readdir(new URL(directory, feature))) {
      const source = await readFile(new URL(directory + name, feature), "utf8");
      assert.doesNotMatch(source, /dangerouslySetInnerHTML|\beval\(|innerHTML|sk_(?:live|test)_|whsec_|console\.log/, name);
      if (name !== "recovery.ts" && name !== "recovery-banner.tsx") assert.doesNotMatch(source, /localStorage|sessionStorage/, name);
    }
  }
});

test("sign-in only returns to known Domains pages and carries nothing but the name", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  for (const path of ["/dashboard/domains", "/dashboard/domains/search", "/dashboard/domains/renewals", "/dashboard/domains/12", "/dashboard/domains/12/dns", "/dashboard/domains/portfolio", `/dashboard/domains/orders/${id}`, "/dashboard/domains/manage/12"]) assert.equal(safeReturnPath(path), path);
  assert.equal(safeReturnPath("/dashboard/domains?name=My-Shop.com&evil=1&contact=x"), purchasePath("my-shop.com"));
  assert.equal(purchasePath("a.com"), "/dashboard/domains/search?name=a.com");
  assert.equal(safeReturnPath("/dashboard/domains/search?name=My-Shop.com&evil=1"), purchasePath("my-shop.com"));
  assert.equal(safeReturnPath("/dashboard/domains?name=%3Cscript%3E"), "/dashboard/domains");
  assert.equal(safeReturnPath("/dashboard/domains/portfolio?expiry=30"), "/dashboard/domains/portfolio");
  for (const bad of [null, "", "https://evil.test", "//evil.test", "/\\evil.test", "/dashboard/domains/../../admin", "/dashboard/domains//evil.test", "/dashboard/domains.evil.test", "/admin", "/dashboard/domains/0", "/dashboard/domains/12/evil", "/dashboard/domains/12/dns/x", "/dashboard/domains/unknown?name=a.com", "javascript:alert(1)", "/dashboard/domains\n//evil", " /dashboard/domains", `/dashboard/domains?name=${"a".repeat(300)}.com`]) assert.equal(safeReturnPath(bad), null, String(bad));
  assert.equal(authPath("/login", purchasePath("a.com")), "/login?next=%2Fdashboard%2Fdomains%2Fsearch%3Fname%3Da.com");
  assert.equal(authPath("/register", null), "/register");
});

test("popular extensions are listed first", () => {
  assert.deepEqual(["app", "rw", "org", "co", "com"].map((extension) => ({ extension })).sort(byPopularity).map((item) => item.extension), ["com", "rw", "org", "app", "co"]);
});

test("customers are sent only to the payment provider's own secure pages", () => {
  assert.equal(paymentPage("https://checkout.pawapay.io/code?x=1"), "https://checkout.pawapay.io/code?x=1");
  for (const value of [undefined, "", "not a url", "http://checkout.pawapay.io/", "https://pawapay.io.evil.example/", "https://evilpawapay.io/", "https://user@checkout.pawapay.io/", "https://checkout.pawapay.io:8443/", "javascript:alert(1)"]) assert.equal(paymentPage(value), null, String(value));
});

test("workspace navigation points to real pages and marks one item", async () => {
  const { access } = await import("node:fs/promises");
  const routes = new URL("src/app/(dashboard)/dashboard/domains/", root);
  const items = workspaceGroups.flatMap((group) => group.items);
  assert.equal(new Set(items.map((item) => item.href)).size, items.length);
  for (const item of items) {
    await access(new URL(`${item.href.replace(/^\/dashboard\/domains\/?/, "").replace(/(.)$/, "$1/")}page.tsx`, routes));
    assert.deepEqual(items.filter((entry) => isActive(entry.href, item.href)), [item]);
    assert.equal(safeReturnPath(item.href), item.href);
  }
  const sections = allowedSections(false, []);
  for (const item of domainGroups(12, sections).flatMap((group) => group.items)) {
    await access(new URL(`[domainId]/${item.href.replace("/dashboard/domains/12", "").replace("/", "").replace(/(.)$/, "$1/")}page.tsx`, routes));
    assert.equal(openDomain(item.href).asset, 12);
    assert.equal(safeReturnPath(item.href), item.href);
    assert.deepEqual(items.filter((entry) => isActive(entry.href, item.href)).map((entry) => entry.label), ["My domains"]);
  }
  for (const path of ["/dashboard/domains/0", "/dashboard/domains/12/evil", "/dashboard/domains/orders", "/dashboard"]) assert.equal(openDomain(path), null, path);
  assert.deepEqual(breadcrumbs("/dashboard/domains/12/dns", "shop.com").map((crumb) => crumb.label), ["Domains", "My domains", "shop.com", "DNS records"]);
  assert.deepEqual(breadcrumbs("/dashboard/domains", null), []);
});

test("the business dashboard needs a business, everyone else gets Domains", async () => {
  process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED = "true";
  const { usesDomainDashboard } = await import("../src/features/vizo-domains/shared/purchase.ts?enabled");
  delete process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED;
  const owner = { roles: ["business_owner"] }, customer = { roles: ["customer"] };
  assert.deepEqual([usesDomainDashboard(owner, 0), usesDomainDashboard(owner, 1), usesDomainDashboard(customer, 0), usesDomainDashboard({ roles: ["customer", "business_owner"] }, 2), usesDomainDashboard({ roles: ["super_admin"] }, 0), usesDomainDashboard(null, 0)], [true, false, true, false, false, false]);
  assert.deepEqual([usesDomainDashboard(owner, null), usesDomainDashboard(customer, null)], [false, true], "the role decides when the list is not available");
});

test("shared access shows only the sections the owner allowed", () => {
  assert.deepEqual(allowedSections(true, []), [""]);
  assert.deepEqual(allowedSections(true, ["overview", "dns", "website", "ssl"]), ["", "dns", "nameservers", "security"]);
  assert.equal(allowedSections(false, []).length, 11);
});

test("portfolio filters accept only known values", () => {
  assert.deepEqual(readFilters({ status: "active", expiry: "30", website: "none" }), { status: "active", expiry: "30", website: "none" });
  assert.deepEqual(readFilters({ status: "x", expiry: ["30"], website: "<b>" }), emptyFilters);
  assert.deepEqual(filterQuery({ status: "active", expiry: "60", website: "pending" }), { status: "active", connection: "pending", expiring: 60 });
  assert.deepEqual(filterQuery({ ...emptyFilters, expiry: "expired" }), { expired: 1 });
});

test("DNS records can be searched by name, value and type", () => {
  const records = [{ record_id: 1, name: "shop.com", type: "A", ttl: 300, content: "203.0.113.5" }, { record_id: 2, name: "shop.com", type: "MX", ttl: 300, content: "mail.host.com", priority: 5 }, { record_id: 3, name: "www.shop.com", type: "CNAME", ttl: 300, content: "shop.com" }];
  const ids = (text, type = "") => filterRecords(records, text, type).map((record) => record.record_id);
  assert.deepEqual([ids(""), ids("WWW"), ids("mail"), ids("", "A"), ids("mail", "A")], [[1, 2, 3], [3], [2], [1], []]);
});

test("history uses plain words", () => {
  assert.equal(eventText("dns.delete.12"), "DNS record deleted");
  assert.equal(eventText("website.verify"), "Website connection");
  assert.equal(eventText("something_new"), "Something new");
  assert.equal(messageText("a.com — checkout — awaiting_payment"), "Checkout for a.com: awaiting payment.");
  assert.equal(messageText("Payment confirmed for a.com."), "Payment confirmed for a.com.");
});

test("a Mulla payment sends network, number and amount, and nothing else", () => {
  const valid = validators[registry.post_api_domains_orders_id_payment.body.schema];
  const body = { provider: "MTN_RW", phone_number: "0781234567", amount: 27200 };
  assert.equal(valid(body), true);
  for (const change of [{ provider: "MPESA" }, { phone_number: "12" }, { amount: "27200" }, { amount: 0 }, { pin: "1234" }]) assert.equal(valid({ ...body, ...change }), false, JSON.stringify(change));
});
