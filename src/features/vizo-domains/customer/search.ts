/** Same limit as DomainController::search and ::quote. */
export const searchLimit = 80;

const popular = ["com", "rw", "net", "org"];

/** Best known extensions first, then alphabetical. */
export function byPopularity(a: { extension: string }, b: { extension: string }): number {
  const rank = (value: string) => (popular.indexOf(value) + 1) || popular.length + 1;
  return rank(a.extension) - rank(b.extension) || a.extension.localeCompare(b.extension);
}

/** Mirrors DomainController::names(): one label, an optional extension, spaces become hyphens. */
export function normalizeSearch(input: string): string | null {
  const value = input.trim().toLowerCase();
  const parts = value.split(".");
  if (!value || value.length > searchLimit || parts.length > 2) return null;
  const label = parts[0].replace(/ +/g, "-");
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) return null;
  if (parts.length === 2 && !/^[a-z]{2,32}$/.test(parts[1])) return null;
  return parts.length === 2 ? `${label}.${parts[1]}` : label;
}
