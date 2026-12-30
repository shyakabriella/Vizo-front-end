import { normalizeSearch } from "../customer/search.ts";

export const domainsEnabled = process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED === "true";
/** The public search page needs the registrar connection. Until then visitors use the homepage search. */
export const domainSearchEnabled = domainsEnabled && process.env.NEXT_PUBLIC_VIZO_DOMAIN_SEARCH_ENABLED === "true";
export const domainSearchPath = domainSearchEnabled ? "/domains" : "/#find-a-domain";

const base = "/dashboard/domains";
export const customerDashboard = base;
/** Search, cart and quotation inside the customer dashboard. */
export const dashboardSearch = `${base}/search`;
/** Checks every name in the cart again, then takes the customer through the order. */
export const dashboardCheckout = `${base}/checkout`;
/** Until the domain dashboard is open, customers come back to their cart after signing in. */
export const cartCheckout = "/cart?checkout=1";
export const afterCheckoutSignIn = domainsEnabled ? dashboardCheckout : cartCheckout;
const pages = /^\/dashboard\/domains(?:\/(?:search|checkout|portfolio|transfers|websites|connections|billing|payments|renewals|notifications|activity|security|support|orders(?:\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?|manage\/[1-9]\d{0,15}|[1-9]\d{0,15}(?:\/(?:dns|nameservers|website|redirects|security|access|renewal|contacts|activity|traffic))?))?$/;

/** The only thing carried through sign-in is the public domain name. */
export function purchasePath(name: string): string {
  return `${dashboardSearch}?name=${encodeURIComponent(name)}`;
}

/** Rebuilds a known Domains address from scratch. Anything else, including other sites, becomes null. */
const cloudPages = /^\/dashboard\/cloud(?:\/(?:servers\/[1-9]\d{0,15}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}))?$/;

export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || value.length > 200) return null;
  if (cloudPages.test(value)) return value;
  if (pages.test(value)) return value;
  // Links made before the workspace existed carry the name on the base address.
  const from = [dashboardSearch, base].find((path) => value.startsWith(`${path}?`));
  // Filters are not carried through sign-in, only the page.
  if (!from) { const page = value.split("?")[0]; return pages.test(page) ? page : null; }
  const name = normalizeSearch(new URLSearchParams(value.slice(from.length + 1)).get("name") ?? "");
  return name?.includes(".") ? purchasePath(name) : from;
}

export function authPath(page: "/login" | "/register", next: string | null): string {
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}

/** After choosing "manage my business" on the register page. An account that already has a business stays on its dashboard. */
export const businessStart = "/dashboard?start=business";
export const createBusinessPath = "/dashboard/businesses/create";

/**
 * Which dashboard an account gets. The business dashboard needs a business, owned or shared. Everyone else gets Domains.
 * `businesses` is null when the list could not be loaded. Then the role decides, so nobody loses business tools by accident.
 */
export function usesDomainDashboard(user: { roles: readonly string[] } | null | undefined, businesses: number | null): boolean {
  if (!domainsEnabled || !user || user.roles.includes("super_admin")) return false;
  return businesses === null ? isDomainCustomer(user) : businesses === 0;
}

/** Someone who only buys domains: no business tools are shown until they create or join a business. */
export function isDomainCustomer(user: { roles: readonly string[] } | null | undefined): boolean {
  return domainsEnabled && Boolean(user?.roles.length) && user!.roles.every((role) => role === "customer");
}

export function homeFor(user: { roles: readonly string[] }, next: string | null = null): string {
  if (next) return next;
  if (user.roles.includes("super_admin")) return "/admin";
  return isDomainCustomer(user) ? base : "/dashboard";
}
