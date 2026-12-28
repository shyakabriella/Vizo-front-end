import { normalizeSearch } from "../customer/search.ts";

export const domainsEnabled = process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED === "true";
/** The public search page needs the registrar connection. Until then visitors use the homepage search. */
export const domainSearchEnabled = domainsEnabled && process.env.NEXT_PUBLIC_VIZO_DOMAIN_SEARCH_ENABLED === "true";
export const domainSearchPath = domainSearchEnabled ? "/domains" : "/#find-a-domain";

const base = "/dashboard/domains";
export const customerDashboard = base;
/** Until the domain dashboard is open, customers come back to their cart after signing in. */
export const cartCheckout = "/cart?checkout=1";
export const afterCheckoutSignIn = domainsEnabled ? customerDashboard : cartCheckout;
const pages = /^\/dashboard\/domains(?:\/(?:portfolio|billing|activity|orders(?:\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?|manage\/[1-9]\d{0,15}))?$/;

/** The only thing carried through sign-in is the public domain name. */
export function purchasePath(name: string): string {
  return `${base}?name=${encodeURIComponent(name)}`;
}

/** Rebuilds a known Domains address from scratch. Anything else, including other sites, becomes null. */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || value.length > 200) return null;
  if (pages.test(value)) return value;
  if (!value.startsWith(`${base}?`)) return null;
  const name = normalizeSearch(new URLSearchParams(value.slice(base.length + 1)).get("name") ?? "");
  return name?.includes(".") ? purchasePath(name) : base;
}

export function authPath(page: "/login" | "/register", next: string | null): string {
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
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
