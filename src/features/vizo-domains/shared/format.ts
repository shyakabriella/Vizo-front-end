const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/;

/** The API returns UTC timestamps, either ISO 8601 or "YYYY-MM-DD HH:MM:SS". */
export function parseTime(value: string | null | undefined): number {
  if (!value) return Number.NaN;
  const normalized = value.replace(" ", "T");
  return Date.parse(zoned.test(normalized) ? normalized : `${normalized}Z`);
}

export function formatDate(value: string | null | undefined, time = false): string {
  const parsed = parseTime(value);
  if (!Number.isFinite(parsed)) return "Not available";
  return new Intl.DateTimeFormat("en-RW", time
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" }).format(parsed);
}

export function formatMoney(value: number, currency = "RWF"): string {
  return `${new Intl.NumberFormat("en-RW").format(value)} ${currency}`;
}

export function humanize(value: string | null | undefined): string {
  if (!value) return "None";
  const text = value.replace(/[_.]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function daysUntil(value: string | null, now: number): number | null {
  const parsed = parseTime(value);
  return Number.isFinite(parsed) ? Math.ceil((parsed - now) / 86_400_000) : null;
}
