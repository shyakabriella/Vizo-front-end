/**
 * Used on the server only, so the cost and the margin never reach the browser.
 * Costs are Cloudflare Registrar prices in US cents (first year, renewal), read on 27 December 2026
 * from cfdomainpricing.com. Replace them with the registrar's own answers when the API is connected.
 */
const margin = 500;
const costs: Record<string, [number, number]> = {
  com: [1117, 1117], net: [1186, 1186], org: [850, 1120], online: [499, 2770], store: [499, 4220],
  site: [499, 2770], xyz: [1350, 1350], app: [820, 1420], dev: [820, 1220], info: [2120, 2120],
};

export type DomainPrice = { first: number; renewal: number };

/** Selling prices in US cents. An ending without a price cannot be added to the cart. */
export function sellingPrices(): Record<string, DomainPrice> {
  return Object.fromEntries(Object.entries(costs).map(([ending, [first, renewal]]) => [ending, { first: first + margin, renewal: renewal + margin }]));
}
