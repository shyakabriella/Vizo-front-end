/** Whole Rwandan francs for one year, tax included. */
export type DomainPrice = { first: number; renewal: number | null };
export type DomainPrices = Record<string, DomainPrice>;

const whole = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;

/**
 * Prices that a Vizo administrator approved, read from the Vizo API on the server.
 * Without an answer there are no prices: visitors can then ask for one, and never see a guess.
 */
export async function approvedPrices(request: typeof fetch = fetch, api = process.env.NEXT_PUBLIC_API_URL): Promise<DomainPrices> {
  if (!api) return {};
  try {
    const response = await request(`${api.replace(/\/+$/, "")}/domains/prices`, {
      headers: { Accept: "application/json", "X-Domains-Version": "1" }, next: { revalidate: 60 }, signal: AbortSignal.timeout(4_000),
    } as RequestInit);
    if (!response.ok) return {};
    const body = (await response.json()) as { data?: { currency?: string; prices?: { extension: string; registration_rwf: number; renewal_rwf: number }[] } };
    if (body.data?.currency !== "RWF" || !Array.isArray(body.data.prices)) return {};
    return Object.fromEntries(body.data.prices.filter((item) => typeof item.extension === "string" && whole(item.registration_rwf) && whole(item.renewal_rwf))
      .map((item) => [item.extension, { first: item.registration_rwf, renewal: item.renewal_rwf }]));
  } catch {
    return {};
  }
}
