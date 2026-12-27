/*
 * Account-scoped markers for checkouts whose result is not known yet.
 * They hold a quotation identifier, the domain name and times. Never contact or payment data.
 * The server is authoritative: one quotation can only ever produce one order.
 */
export type CheckoutMarker = { quote: string; name: string; expires: number; at: number };

const prefix = "vizo-domain-checkout:";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const recoveryWindow = 24 * 60 * 60 * 1000;

const key = (user: number) => `${prefix}${user}`;

function valid(value: unknown): value is CheckoutMarker {
  const marker = value as CheckoutMarker;
  return Boolean(marker) && typeof marker === "object" && typeof marker.quote === "string" && uuid.test(marker.quote) &&
    typeof marker.name === "string" && marker.name.length <= 80 && Number.isFinite(marker.expires) && Number.isFinite(marker.at);
}

export function readMarkers(user: number, storage: Storage = window.localStorage, now = Date.now()): CheckoutMarker[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key(user)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(valid).filter((marker) => now - marker.at < recoveryWindow).slice(-10) : [];
  } catch {
    return [];
  }
}

function store(user: number, markers: CheckoutMarker[], storage: Storage) {
  try {
    if (markers.length) storage.setItem(key(user), JSON.stringify(markers));
    else storage.removeItem(key(user));
  } catch {
    // Storage may be full or blocked. Server-side idempotency still protects the order.
  }
}

export function addMarker(user: number, marker: CheckoutMarker, storage: Storage = window.localStorage) {
  const { quote, name, expires, at } = marker;
  store(user, [...readMarkers(user, storage).filter((entry) => entry.quote !== quote), { quote, name, expires, at }], storage);
}

export function removeMarker(user: number, quote: string, storage: Storage = window.localStorage) {
  store(user, readMarkers(user, storage).filter((entry) => entry.quote !== quote), storage);
}
