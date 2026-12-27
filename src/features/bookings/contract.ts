import { z } from "zod";

export const mode = z.enum(["staff", "resource", "capacity", "table", "request"]);
export const status = z.enum(["pending_confirmation", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "rejected", "no_show", "expired"]);
const id = z.string().regex(/^[A-Za-z0-9-]+$/);
const dateTime = z.iso.datetime({ offset: true });
const optionalText = z.string().nullish();
const item = z.object({ id, name: z.string() });
const pricing = z.object({
  pricing_type: optionalText, currency: optionalText, price: optionalText, price_min: optionalText, price_max: optionalText,
});

export const configuration = z.object({
  timezone: z.string(), email_required: z.boolean(), email_configured: z.boolean(), horizon: z.number().int(),
  services: z.array(item.extend({
    offering: id, location: item, mode, duration: z.number().int().positive(),
    min_party: z.number().int().positive(), max_party: z.number().int().positive(),
    staff: z.array(item), instructions: optionalText, pricing,
  })),
});
export const slotList = z.object({ timezone: z.string(), slots: z.array(dateTime), state: z.enum(["available", "unavailable"]) });
export const booking = z.object({
  whatsapp_url: z.string().nullish(),
  id, status, starts_at: dateTime, ends_at: dateTime, party_size: z.number().int().positive(),
  details: z.object({
    service: z.string(), location: z.string(), duration: z.number().int(), timezone: z.string(),
    pricing, confirmation: optionalText, instructions: optionalText,
    cancel: z.union([z.boolean(), z.literal(0), z.literal(1), z.literal("0"), z.literal("1")]).transform((value) => value === true || value === 1 || value === "1"),
    reschedule: z.union([z.boolean(), z.literal(0), z.literal(1), z.literal("0"), z.literal("1")]).transform((value) => value === true || value === 1 || value === "1"),
  }),
  management_token: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  service_id: id.nullish(),
  customer: z.object({ name: z.string(), phone: z.string(), email: optionalText, note: optionalText }).nullish(),
  profiles: z.array(item.extend({ kind: z.string() })).optional(),
  history: z.array(z.object({ from_status: optionalText, to_status: status, reason: optionalText, event: z.string(), created_at: z.string() })).optional(),
  notifications: z.array(z.object({ event: z.string(), channel: z.string(), status: z.string(), sent_at: optionalText })).optional(),
});
export const bookingList = z.object({ items: z.array(booking), page: z.number(), pages: z.number(), total: z.number() });
const rules = z.record(z.string(), z.union([z.string(), z.boolean(), z.number(), z.null()]));
export const overview = z.object({
  id, enabled: z.boolean(), timezone: z.string(), can_manage: z.boolean(),
  can_configure: z.boolean().default(false),
  team: z.array(z.object({ id: z.number(), name: z.string(), permission: z.enum(["", "manager", "read_only"]) })).default([]), rules,
  locations: z.array(item.extend({ hours_configured: z.boolean() })),
  catalog: z.array(item),
  services: z.array(z.object({ id, offering: id.nullish(), name: optionalText, location: id.nullish(),
    mode, active: z.boolean(), rules: z.union([rules, z.tuple([])]), profiles: z.array(id) })),
  profiles: z.array(item.extend({ kind: z.enum(["staff", "resource", "table"]), location: id.nullish(),
    active: z.boolean(), capacity: z.number(), user: z.number().nullish() })),
  stats: z.object({ today: z.number(), upcoming: z.number(), pending: z.number(), completed: z.number(),
    cancelled: z.number(), no_show: z.number() }),
  email_configured: z.boolean(),
});
const periods = z.array(z.tuple([z.string(), z.string()]));
const scheduleMap = z.union([z.record(z.string(), periods), z.array(periods)]);
export const schedule = z.object({ weekly: scheduleMap, exceptions: scheduleMap });
export type Configuration = z.infer<typeof configuration>;
export type Booking = z.infer<typeof booking>;

export function envelope<T extends z.ZodType>(contract: T, payload: unknown): z.output<T> {
  const response = z.object({ success: z.literal(true), data: z.unknown() }).parse(payload);
  return contract.parse(response.data);
}

export function requestKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (value) => value.toString(16).padStart(2, "0")).join("");
}

export function instant(value: string) {
  return new Date(value).toISOString().replace(/\.\d{3}Z$/, "+00:00");
}

export function localDate(value: string | Date, timeZone: string) {
  const part = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date(value));
  return ["year", "month", "day"].map((kind) => part.find((entry) => entry.type === kind)?.value).join("-");
}
