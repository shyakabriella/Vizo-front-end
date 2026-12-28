/** Name rules shared by the browser and the server. No registry access here. */
export const domainExtensions = ["com", "rw", "co.rw", "net", "org", "online", "store", "site", "xyz", "app", "dev", "info"];
/** Endings that Vizo can sell but that the homepage does not list. */
export const moreExtensions = ["co", "io"];
export const allExtensions = [...domainExtensions, ...moreExtensions];
export type DomainStatus = "available" | "taken" | "unknown";
export type DomainResult = { name: string; status: DomainStatus };

const validLabel = (label: string) => label.length >= 2 && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label) && label.slice(2, 4) !== "--";

/** Splits what a visitor has typed so far. The ending may be unfinished, for example "shop.co". */
export function splitDomain(input: string): { label: string; ending: string | null; valid: boolean } {
  const value = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "").replace(/\s+/g, "");
  const dot = value.indexOf(".");
  const label = dot === -1 ? value : value.slice(0, dot);
  return { label, ending: dot === -1 ? null : value.slice(dot + 1), valid: validLabel(label) };
}

/** Endings to show: all while none is typed, the matching ones while typing, and the chosen one first. */
export function matchingExtensions(ending: string | null): string[] {
  if (!ending) return domainExtensions;
  if (domainExtensions.includes(ending)) return [ending, ...domainExtensions.filter((item) => item !== ending)];
  const matches = domainExtensions.filter((item) => item.startsWith(ending));
  return matches.length > 0 ? matches : domainExtensions;
}

export const knownEnding = (ending: string | null) => !ending || domainExtensions.some((item) => item.startsWith(ending));

/** The rest of the name, shown in grey after the text. */
export function completion(input: string): string {
  const { label, ending, valid } = splitDomain(input);
  if (!valid || /\s|\//.test(input)) return "";
  if (ending === null) return `.${domainExtensions[0]}`;
  if (domainExtensions.includes(ending)) return "";
  const match = domainExtensions.find((item) => item.startsWith(ending));
  return match && label ? match.slice(ending.length) : "";
}

export function similarNames(label: string): string[] {
  return [`get${label}`, `my${label}`, `${label}online`, `${label}rwanda`].filter(validLabel).map((item) => `${item}.com`);
}
