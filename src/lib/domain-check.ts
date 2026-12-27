import { createConnection } from "node:net";

/** Free public registry lookups. They answer whether a name is registered, not what it costs. */
const whois = "whois:";
const registries: Record<string, string> = {
  com: "https://rdap.verisign.com/com/v1/domain/",
  rw: whois,
  "co.rw": whois,
  net: "https://rdap.verisign.com/net/v1/domain/",
  org: "https://rdap.publicinterestregistry.org/rdap/domain/",
  africa: "https://rdap.nic.africa/rdap/domain/",
  online: "https://rdap.radix.host/rdap/domain/",
  store: "https://rdap.radix.host/rdap/domain/",
};

export const domainExtensions = Object.keys(registries);
export type DomainStatus = "available" | "taken" | "unknown";
export type DomainResult = { name: string; status: DomainStatus };

/** Turns what a visitor typed into the names to look up. The typed extension comes first. */
export function domainNames(input: string): string[] | null {
  const value = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "").replace(/\.$/, "");
  const dot = value.indexOf(".");
  const label = dot === -1 ? value.replace(/\s+/g, "") : value.slice(0, dot);
  const extension = dot === -1 ? null : value.slice(dot + 1);
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label) || label.length < 2 || label.slice(2, 4) === "--") return null;
  if (extension !== null && !Object.hasOwn(registries, extension)) return null;
  const order = extension ? [extension, ...domainExtensions.filter((item) => item !== extension)] : domainExtensions;
  return order.map((item) => `${label}.${item}`);
}

/** The .rw registry offers WHOIS; its RDAP address has no valid certificate. */
function rwandaWhois(name: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let text = "";
    const socket = createConnection({ host: "whois.ricta.org.rw", port: 43 }, () => socket.write(`${name}\r\n`));
    const timer = setTimeout(() => socket.destroy(new Error("timeout")), 6_000);
    socket.setEncoding("utf8");
    socket.on("data", (part) => {
      text += part;
      if (text.length > 20_000) socket.destroy(new Error("too long"));
    });
    socket.on("end", () => resolve(text));
    socket.on("error", reject);
    socket.on("close", () => {
      clearTimeout(timer);
      reject(new Error("closed"));
    });
  });
}

export function whoisStatus(name: string, text: string): DomainStatus {
  const lines = text.toLowerCase().split(/\r?\n/).map((line) => line.trim());
  if (!lines.includes(`domain name: ${name}`)) return "unknown";
  // The registry repeats the name even when it is free.
  if (lines.some((line) => line.startsWith("the queried object does not exist"))) return "available";
  return lines.some((line) => line.startsWith("registry domain id:")) ? "taken" : "unknown";
}

const cache = new Map<string, { status: DomainStatus; until: number }>();

export async function lookup(name: string, request: typeof fetch = fetch, now = Date.now()): Promise<DomainResult> {
  const known = cache.get(name);
  if (known && known.until > now) return { name, status: known.status };
  let status: DomainStatus = "unknown";
  try {
    const registry = registries[name.slice(name.indexOf(".") + 1)];
    if (registry === whois) {
      status = whoisStatus(name, await rwandaWhois(name));
    } else {
      const response = await request(registry + name, {
        cache: "no-store", headers: { Accept: "application/rdap+json" }, signal: AbortSignal.timeout(6_000),
      });
      status = response.status === 200 ? "taken" : response.status === 404 ? "available" : "unknown";
      await response.body?.cancel();
    }
  } catch {
    // Never guess: a failed lookup is shown as "could not check".
  }
  if (status !== "unknown") {
    if (cache.size >= 2_000) cache.clear();
    cache.set(name, { status, until: now + 60_000 });
  }
  return { name, status };
}

/** Fixed one-minute windows: 15 searches for one visitor and 120 for everyone together. */
export function createLimiter(perVisitor = 15, total = 120) {
  let window = 0;
  let all = 0;
  let visitors = new Map<string, number>();
  return (visitor: string, now = Date.now()) => {
    const current = Math.floor(now / 60_000);
    if (current !== window) [window, all, visitors] = [current, 0, new Map()];
    const count = visitors.get(visitor) ?? 0;
    if (count >= perVisitor || all >= total) return false;
    visitors.set(visitor, count + 1);
    all += 1;
    return true;
  };
}
