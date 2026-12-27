import "server-only";
import { authorizedHostedHost, hostedBackendUrl } from "@/features/vizo-sites/hosted-request";
import { envelope, storefront } from "./contract";

export async function forwardCommerce(host: string, body: string, key?: string | null) {
  const headers: Record<string, string> = { "X-Vizo-Hosted-Host": host, "Content-Type": "application/json", Accept: "application/json" };
  if (key && /^[a-f0-9]{64}$/.test(key)) headers["Idempotency-Key"] = key;
  return fetch(hostedBackendUrl("commerce"), {
    method: "POST", headers, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
  });
}

export async function hostedStorefront(restaurant = false) {
  if (process.env.VIZO_PUBLIC_COMMERCE_ENABLED !== "true") return null;
  const host = await authorizedHostedHost();
  if (!host) return null;
  try {
    async function catalogPage(page: number) {
      const response = await forwardCommerce(host!, JSON.stringify({ action: "catalog", data: restaurant ? { restaurant, page } : { page } }));
      if (!response.ok) throw new Error("Ordering catalog unavailable");
      return envelope(storefront, await response.json());
    }
    const first = await catalogPage(1);
    if (!restaurant) return first;
    const items = [...first.items];
    for (let page = 2; page <= first.last_page; page += 6) {
      const pages = await Promise.all(Array.from({ length: Math.min(6, first.last_page - page + 1) },
        (_, index) => catalogPage(page + index)));
      items.push(...pages.flatMap((result) => result.items));
    }
    return { ...first, items };
  } catch {
    return null;
  }
}
