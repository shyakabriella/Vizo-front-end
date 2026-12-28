export type PortfolioFilters = { status: string; expiry: string; website: string };
export const emptyFilters: PortfolioFilters = { status: "", expiry: "", website: "" };

const allowed: Record<keyof PortfolioFilters, string[]> = {
  status: ["active", "expired", "verification_required", "suspended"], expiry: ["30", "60", "90", "expired"], website: ["connected", "pending", "none"],
};

/** Filters can come from a link. Anything unknown is ignored. */
export function readFilters(params: Record<string, string | string[] | undefined>): PortfolioFilters {
  const pick = (key: keyof PortfolioFilters) => { const value = params[key]; return typeof value === "string" && allowed[key].includes(value) ? value : ""; };
  return { status: pick("status"), expiry: pick("expiry"), website: pick("website") };
}

export function filterQuery({ status, expiry, website }: PortfolioFilters) {
  return {
    ...(status ? { status } : {}), ...(website ? { connection: website } : {}),
    ...(expiry === "expired" ? { expired: 1 } : expiry ? { expiring: Number(expiry) } : {}),
  };
}
