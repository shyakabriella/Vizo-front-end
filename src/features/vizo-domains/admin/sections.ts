export const adminSections = {
  overview: "Overview",
  portfolio: "Domains",
  orders: "Orders and payments",
  customers: "Customers",
  registrar: "Registrar and margin",
  pricing: "Pricing",
  extensions: "Extensions",
  providers: "Providers",
  operations: "Operations",
  notifications: "Notifications",
  audit: "Audit",
} as const;

export type AdminSection = keyof typeof adminSections;

const identifiers: Partial<Record<AdminSection, RegExp>> = {
  portfolio: /^[1-9]\d{0,15}$/,
  customers: /^[1-9]\d{0,15}$/,
  orders: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/,
};

export function parseAdminPath(path: string[] = []): { section: AdminSection; id?: string } | null {
  if (path.length === 0) return { section: "overview" };
  const [name, id] = path;
  if (path.length > 2 || name === "overview" || !Object.prototype.hasOwnProperty.call(adminSections, name)) return null;
  if (name === "orders" && id === "pending") return { section: "orders", id };
  const section = name as AdminSection;
  if (id === undefined) return { section };
  return identifiers[section]?.test(id) ? { section, id } : null;
}
