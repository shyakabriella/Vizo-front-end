import { z } from "zod";

export const currency = z.enum(["RWF", "USD", "EUR"]);
const minor = z.number().int().min(0).max(1_000_000_000_000);
const id = z.string().regex(/^[A-Za-z0-9-]+$/);
const optionalText = z.string().nullish();
const variant = z.object({
  public_id: id, name: z.string(), price_minor: minor, compare_at_minor: minor.nullish(),
  stock: z.record(id, z.number().int().nonnegative()).nullish(),
  attributes: z.union([z.record(z.string(), z.string()), z.tuple([])]).nullish(),
});
const option = z.object({ public_id: id, name: z.string(), price_minor: minor });
const group = z.object({
  public_id: id, name: z.string(), description: optionalText, minimum_selections: z.number().int(),
  maximum_selections: z.number().int(), options: z.array(option),
});
const assignment = z.object({ id, pickup: z.boolean(), delivery: z.boolean(), dine_in: z.boolean().optional() });
const zone = z.object({
  public_id: id, name: z.string(), delivery_fee_minor: minor, minimum_order_minor: minor,
  free_delivery_above_minor: minor.nullable(), estimated_min_minutes: z.number().int().nullable(),
  estimated_max_minutes: z.number().int().nullable(),
});
export const storefront = z.object({
  timezone: z.string().optional(),
  limits: z.object({ maximum_cart_lines: z.number(), maximum_line_quantity: z.number(), maximum_order_quantity: z.number() }).optional(),
  currency, page: z.number(), last_page: z.number(),
  locations: z.array(assignment.extend({ name: z.string(), scheduled: z.boolean().optional(), latitude: z.number().nullish(), longitude: z.number().nullish(), zones: z.array(zone) })),
  items: z.array(z.object({
    public_id: id, name: z.string(), type: z.enum(["product", "menu_item"]), category_name: optionalText,
    short_description: optionalText, description: optionalText,
    minimum_quantity: z.number().int(), maximum_quantity: z.number().int(),
    variants: z.array(variant), modifiers: z.array(group), locations: z.array(assignment),
  })),
});
export const amounts = z.object({
  currency, subtotal_minor: minor, discount_minor: minor, delivery_fee_minor: minor,
  tax_minor: minor, total_minor: minor, total_quantity: z.number().int(),
});
export const receipt = amounts.extend({
  whatsapp_url: z.string().nullish(),
  public_id: id, status: z.string(), payment_status: z.string(), fulfillment_type: z.enum(["pickup", "delivery", "dine_in"]),
  management_token: z.string().regex(/^[a-f0-9]{64}$/).optional(), customer_may_cancel: z.boolean(),
  estimated_ready_at: optionalText, customer_name: optionalText,
  snapshot: z.object({ scheduled_at: optionalText, timezone: optionalText, delivery_review: z.boolean().optional(), location: optionalText, zone: optionalText, fulfillment_instructions: optionalText }),
  items: z.array(z.object({
    quantity: z.number().int(), line_total_minor: minor,
    snapshot: z.object({ name: z.string(), variant: z.string(), modifiers: z.array(z.object({ option: z.string() })) }),
  })),
});

export function envelope<T extends z.ZodType>(contract: T, payload: unknown): z.output<T> {
  const response = z.object({ success: z.literal(true), data: z.unknown() }).parse(payload);
  return contract.parse(response.data);
}

export function minorPrice(value: number, code: z.infer<typeof currency>) {
  return Intl.NumberFormat(undefined, { style: "currency", currency: code }).format(code === "RWF" ? value : value / 100);
}

export function checkoutKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (value) => value.toString(16).padStart(2, "0")).join("");
}

export type CommerceCatalog = z.infer<typeof storefront>;
export type CommerceProduct = CommerceCatalog["items"][number];

export const restaurantQuote = amounts.extend({
  quote_fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  delivery_review: z.boolean(),
  delivery_estimate: z.object({ minimum: z.number().nullable(), maximum: z.number().nullable() }).nullable(),
  lines: z.array(z.object({
    quantity: z.number(),
    line_total_minor: minor,
    details: z.object({ name: z.string(), variant: z.string(), modifiers: z.array(z.object({ option: z.string() })) }),
  })),
});
