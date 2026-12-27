import "server-only";
import { authorizedHostedHost, hostedBackendUrl } from "@/features/vizo-sites/hosted-request";
import { configuration, envelope } from "./contract";

export async function forwardBooking(host: string, payload: string, key?: string | null) {
  const headers: Record<string, string> = { "X-Vizo-Hosted-Host": host, "Content-Type": "application/json", Accept: "application/json" };
  if (key && /^[a-f0-9]{64}$/.test(key)) headers["Idempotency-Key"] = key;
  return fetch(hostedBackendUrl("booking"), {
    method: "POST", headers, body: payload, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(7000),
  });
}

export async function hostedBookingConfiguration() {
  if (process.env.VIZO_PUBLIC_BOOKINGS_ENABLED !== "true") return null;
  const host = await authorizedHostedHost();
  if (!host) return null;
  try {
    const response = await forwardBooking(host, JSON.stringify({ action: "configuration" }));
    return response.ok ? envelope(configuration, await response.json()) : null;
  } catch {
    return null;
  }
}
