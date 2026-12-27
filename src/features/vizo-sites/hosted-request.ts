import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { cache } from "react";

import { contentSchema } from "./content";
const hostname = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;
const valid = (host: string) => host.length <= 253 && hostname.test(host);

export function hostedBackendUrl(resource: "website" | "commerce" | "booking") {
  const configured = process.env.VIZO_HOSTED_BACKEND_PORT;
  const port = configured && /^[1-9][0-9]{0,4}$/.test(configured) && Number(configured) <= 65535 ? configured : "3918";
  return `http://127.0.0.1:${port}/api/hosted/${resource}`;
}

export async function authorizedHostedHost(): Promise<string | null> {
  const request = await headers();
  const proof = request.get("x-vizo-hosted-proof") ?? "";
  const secret = process.env.VIZO_HOSTED_PROXY_SECRET;
  const host = request.get("x-vizo-hosted-host") ?? "";
  if (!secret || secret.length < 32 || Buffer.byteLength(proof) !== Buffer.byteLength(secret)
    || !timingSafeEqual(Buffer.from(proof), Buffer.from(secret)) || !valid(host)) return null;

  return host;
}

export const hostedRequest = cache(async () => {
  const host = await authorizedHostedHost();
  if (!host) return null;

  const response = await fetch(hostedBackendUrl("website"), {
    cache: "no-store",
    redirect: "error",
    headers: { "X-Vizo-Hosted-Host": host, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) return null;
  const site = contentSchema.safeParse(await response.json().catch(() => null));
  if (!site.success) return null;

  const canonical = response.headers.get("x-vizo-canonical-host") ?? host;
  if (!valid(canonical)) return null;
  return { host, site: site.data, origin: `https://${canonical}`, canonical, date: response.headers.get("x-vizo-revision-date") ?? undefined };
});
