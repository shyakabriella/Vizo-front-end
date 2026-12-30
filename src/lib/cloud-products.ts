/** A cloud server as customers see it. Prices are whole Rwandan francs for one month. */
export type CloudProduct = {
  code: string;
  name: string;
  region: string;
  cpu: number;
  ramGb: number;
  diskGb: number;
  monthly: number;
};

export type CloudPrices = { open: boolean; vatIncluded: boolean; products: CloudProduct[] };

const none: CloudPrices = { open: false, vatIncluded: false, products: [] };
const whole = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;

export function readCloudPrices(body: unknown): CloudPrices {
  const data = (body as { data?: { currency?: string; open?: boolean; vat_included?: boolean; products?: Record<string, unknown>[] } } | null)?.data;
  if (data?.currency !== "RWF" || !Array.isArray(data.products)) return none;

  return {
    open: data.open === true,
    vatIncluded: data.vat_included === true,
    products: data.products.flatMap((item) => {
      const { code, name, region, cpu, ram_gb: ramGb, disk_gb: diskGb, monthly_rwf: monthly } = item;
      if (typeof code !== "string" || typeof name !== "string" || typeof region !== "string") return [];
      if (!whole(cpu) || !whole(ramGb) || !whole(diskGb) || !whole(monthly)) return [];
      return [{ code, name, region, cpu, ramGb, diskGb, monthly }];
    }),
  };
}

/** Without an answer from the Vizo API there are no prices: visitors never see a guessed one. */
export async function cloudPrices(request: typeof fetch = fetch, api = process.env.NEXT_PUBLIC_API_URL): Promise<CloudPrices> {
  if (!api) return none;
  try {
    const response = await request(`${api.replace(/\/+$/, "")}/cloud/products`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4_000),
    } as RequestInit);
    return response.ok ? readCloudPrices(await response.json()) : none;
  } catch {
    return none;
  }
}
