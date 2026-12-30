/** Navigation of the customer domain workspace. Every entry has a working page behind it. */
export const workspaceBase = "/dashboard/domains";

export type NavItem = { href: string; label: string; icon: string };
export type NavGroup = { label: string; items: NavItem[] };

export const workspaceGroups: NavGroup[] = [
  { label: "Domains", items: [
    { href: workspaceBase, label: "Account overview", icon: "overview" },
    { href: `${workspaceBase}/portfolio`, label: "My domains", icon: "globe" },
    { href: `${workspaceBase}/search`, label: "Search and buy", icon: "search" },
    { href: `${workspaceBase}/transfers`, label: "Transfers", icon: "transfer" },
    { href: `${workspaceBase}/orders`, label: "Domain orders", icon: "orders" },
  ] },
  { label: "Website services", items: [
    { href: `${workspaceBase}/websites`, label: "My websites", icon: "website" },
    { href: `${workspaceBase}/connections`, label: "Domain connections", icon: "link" },
    { href: "/dashboard/cloud", label: "Cloud servers", icon: "server" },
  ] },
  { label: "Billing", items: [
    { href: `${workspaceBase}/billing`, label: "Invoices", icon: "invoice" },
    { href: `${workspaceBase}/payments`, label: "Payments", icon: "payment" },
    { href: `${workspaceBase}/renewals`, label: "Renewals", icon: "renewal" },
  ] },
  { label: "Account", items: [
    { href: `${workspaceBase}/notifications`, label: "Notifications", icon: "bell" },
    { href: `${workspaceBase}/activity`, label: "Activity", icon: "activity" },
    { href: `${workspaceBase}/security`, label: "Security", icon: "shield" },
    { href: `${workspaceBase}/support`, label: "Support", icon: "support" },
  ] },
];

/** `right` is what a person with shared access needs. Sections without it belong to the owner only. */
export const domainSections = [
  { key: "", label: "Overview", group: "Manage", icon: "overview", right: "overview" },
  { key: "dns", label: "DNS records", group: "Manage", icon: "dns", right: "dns" },
  { key: "nameservers", label: "Nameservers", group: "Manage", icon: "server", right: "dns" },
  { key: "website", label: "Website", group: "Manage", icon: "website", right: null },
  { key: "redirects", label: "Redirects", group: "Manage", icon: "redirect", right: null },
  { key: "security", label: "Security and SSL", group: "Protect", icon: "shield", right: "ssl" },
  { key: "access", label: "Shared access", group: "Protect", icon: "people", right: null },
  { key: "renewal", label: "Renewal", group: "Registration", icon: "renewal", right: null },
  { key: "contacts", label: "Owner and contacts", group: "Registration", icon: "contact", right: null },
  { key: "activity", label: "Activity and support", group: "History", icon: "activity", right: null },
  { key: "traffic", label: "Traffic", group: "History", icon: "traffic", right: "analytics" },
] as const;

export type SectionKey = (typeof domainSections)[number]["key"];

/** Hides what the server would refuse. The server checks every request again. */
export function allowedSections(delegated: boolean, rights: readonly string[]): SectionKey[] {
  return domainSections.filter((item) => !delegated || item.key === "" || (item.right !== null && rights.includes(item.right))).map((item) => item.key);
}

export const sectionPath = (asset: number | string, key: SectionKey = "") => `${workspaceBase}/${asset}${key ? `/${key}` : ""}`;

export function domainGroups(asset: number, allowed: readonly SectionKey[]): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const item of domainSections) {
    if (!allowed.includes(item.key)) continue;
    let group = groups.find((entry) => entry.label === item.group);
    if (!group) groups.push(group = { label: item.group, items: [] });
    group.items.push({ href: sectionPath(asset, item.key), label: item.label, icon: item.icon });
  }
  return groups;
}

export function isWorkspace(pathname: string): boolean {
  return pathname === workspaceBase || pathname.startsWith(`${workspaceBase}/`);
}

/** The open domain and section, or null outside a single domain. */
export function openDomain(pathname: string): { asset: number; section: SectionKey } | null {
  const [, id, key] = /^\/dashboard\/domains\/([1-9]\d{0,15})(?:\/([a-z]+))?$/.exec(pathname) ?? [];
  const section = domainSections.find((item) => item.key === (key ?? ""));
  return id && section ? { asset: Number(id), section: section.key } : null;
}

export function isActive(href: string, pathname: string): boolean {
  if (pathname === href) return true;
  if (href === `${workspaceBase}/portfolio`) return openDomain(pathname) !== null;
  if (href === `${workspaceBase}/search`) return pathname === `${workspaceBase}/checkout`;
  return href === `${workspaceBase}/orders` && pathname.startsWith(`${href}/`);
}

export type Crumb = { label: string; href?: string };

export function breadcrumbs(pathname: string, domain: string | null): Crumb[] {
  const root: Crumb = { label: "Domains", href: workspaceBase };
  const open = openDomain(pathname);
  if (open) {
    const section = domainSections.find((item) => item.key === open.section)!;
    const name = domain ?? "Domain";
    return [root, { label: "My domains", href: `${workspaceBase}/portfolio` }, ...(open.section ? [{ label: name, href: sectionPath(open.asset) }, { label: section.label }] : [{ label: name }])];
  }
  if (pathname.startsWith(`${workspaceBase}/orders/`)) return [root, { label: "Domain orders", href: `${workspaceBase}/orders` }, { label: "Order" }];
  if (pathname === `${workspaceBase}/checkout`) return [root, { label: "Search and buy", href: `${workspaceBase}/search` }, { label: "Checkout" }];
  const item = workspaceGroups.flatMap((group) => group.items).find((entry) => entry.href === pathname);
  return item && item.href !== workspaceBase ? [root, { label: item.label }] : [];
}
