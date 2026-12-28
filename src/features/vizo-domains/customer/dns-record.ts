import { z } from "zod";

export const recordTypes = ["A", "AAAA", "CNAME", "TXT", "MX", "SRV", "CAA"] as const;
export type RecordType = (typeof recordTypes)[number];

export const recordSchema = z.object({
  record_id: z.number().nullable(), name: z.string(), type: z.string(), ttl: z.number(), content: z.string().optional(), priority: z.number().optional(), proxied: z.boolean().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
});
export type DnsRecord = z.infer<typeof recordSchema>;

export type RecordInput = { label: string; type: RecordType; content: string; ttl: string; priority: string; weight: string; port: string; tag: string; proxied: boolean };
export const emptyRecord: RecordInput = { label: "@", type: "A", content: "", ttl: "300", priority: "10", weight: "0", port: "443", tag: "issue", proxied: false };

const ipv4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const hostname = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const part = "_?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const label = new RegExp(`^(?:@|\\*|(?:\\*\\.)?${part}(?:\\.${part}){0,4})$`);
const reserved = ["_vizo-site", "_cf-custom-hostname"];
const fullName = (input: string, domain: string) => input === "@" ? domain : `${input}.${domain}`;

const whole = (value: string, min: number, max: number) => /^\d{1,5}$/.test(value) && Number(value) >= min && Number(value) <= max;

/** Early feedback only. App\Domains\Records validates again and is authoritative. */
export function recordProblem(input: RecordInput, domain: string, existing: DnsRecord[], editing: DnsRecord | null): string | null {
  if (!label.test(input.label)) return "Use @ for the domain itself, or a name such as www or shop.";
  if (input.label.split(".").some((item) => reserved.includes(item))) return "This name is reserved by Vizo.";
  if (input.type === "SRV" && !/^_[a-z0-9-]{1,20}\._(?:tcp|udp)(?:\.|$)/.test(input.label)) return "An SRV name must look like _service._tcp.";
  if (["A", "AAAA", "MX"].includes(input.type) && input.label.includes("_")) return "This record type cannot use an underscore in its name.";
  if (input.type === "CNAME" && input.label === "@") return "The root of a domain cannot be a CNAME. Use an A or AAAA record.";
  const name = fullName(input.label, domain);
  const content = input.content.trim();
  const others = existing.filter((record) => record.name === name && record.record_id !== editing?.record_id);
  if (input.type === "CNAME" ? others.length > 0 : others.some((record) => record.type === "CNAME")) return "A CNAME cannot share its name with another record. Edit or delete the other record first.";
  if (others.some((record) => record.type === input.type && record.content === content)) return "This record already exists.";
  const limit = input.type === "TXT" ? 2048 : 255;
  if (!content || content.length > limit) return `Enter a value of up to ${limit} characters.`;
  if (input.type === "A" && !ipv4.test(content)) return "Enter a public IPv4 address.";
  if (input.type === "AAAA" && !/^[0-9a-f:]{3,39}$/i.test(content)) return "Enter a public IPv6 address.";
  if (["CNAME", "MX", "SRV", "CAA"].includes(input.type) && (!hostname.test((input.type === "CNAME" ? content.replace(/(^|\.)_/g, "$1") : content).toLowerCase()) || content.toLowerCase() === name)) return "Enter another domain name, such as mail.example.com.";
  if (!input.proxied && !whole(input.ttl, 60, 86400)) return "TTL must be between 60 and 86400 seconds.";
  if (["MX", "SRV"].includes(input.type) && !whole(input.priority, 0, 65535)) return "Priority must be between 0 and 65535.";
  if (input.type === "SRV" && (!whole(input.weight, 0, 65535) || !whole(input.port, 1, 65535))) return "Check the SRV weight and port.";
  return null;
}

export function recordBody(input: RecordInput) {
  return {
    label: input.label, type: input.type, content: input.content.trim(), ttl: input.proxied ? 300 : Number(input.ttl),
    ...(["A", "AAAA", "CNAME"].includes(input.type) && input.proxied ? { proxied: true } : {}),
    ...(["MX", "SRV"].includes(input.type) ? { priority: Number(input.priority) } : {}),
    ...(input.type === "SRV" ? { weight: Number(input.weight), port: Number(input.port) } : {}),
    ...(input.type === "CAA" ? { tag: input.tag } : {}),
  };
}

export function recordInput(record: DnsRecord, domain: string): RecordInput {
  const data = record.data ?? {};
  const text = (value: unknown, fallback: string) => value === undefined || value === null ? fallback : String(value);
  return {
    label: record.name === domain ? "@" : record.name.slice(0, -(domain.length + 1)), type: record.type as RecordType, content: text(record.content ?? data.target ?? data.value, ""),
    ttl: record.ttl > 1 ? String(record.ttl) : "300", priority: text(record.priority ?? data.priority, "10"), weight: text(data.weight, "0"), port: text(data.port, "443"), tag: text(data.tag, "issue"), proxied: record.proxied ?? false,
  };
}

export function recordValue(record: DnsRecord): string {
  if (record.content !== undefined) return record.priority === undefined ? record.content : `${record.priority} ${record.content}`;
  const data = record.data ?? {};
  return record.type === "SRV" ? `${data.priority} ${data.weight} ${data.port} ${data.target}` : record.type === "CAA" ? `${data.flags} ${data.tag} ${data.value}` : "";
}

/** Filters the records that are already loaded. */
export function filterRecords(records: DnsRecord[], text: string, type: string): DnsRecord[] {
  const needle = text.trim().toLowerCase();
  return records.filter((record) => (!type || record.type === type) && (!needle || record.name.toLowerCase().includes(needle) || recordValue(record).toLowerCase().includes(needle)));
}
