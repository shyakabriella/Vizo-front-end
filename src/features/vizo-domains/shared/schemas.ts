import { z } from "zod";

/*
 * Fields used by the interface. The precompiled OpenAPI validators already checked the full
 * response, so these schemas only describe types and are never looser than the contract.
 */
const text = z.string();
const nullable = z.string().nullable();
const int = z.number().int();

export const priceSchema = z.object({
  registration: int, fee: int, discount: int, tax: int, rwf: int.nonnegative(),
  offer: z.object({ available: z.boolean(), tier: nullable }),
});
export const businessSchema = z.object({ id: int.positive(), public_id: text, name: text });
export const orderRow = z.object({
  id: z.uuid(), name: text, purpose: text, status: text, payment: text, registration: text, connection: text,
  reason: nullable, rwf: int.nonnegative(), created_at: text, user_id: int,
});
export const mobileMoneySchema = z.object({ status: text, confirming: z.boolean(), provider: text, reference: nullable, message: nullable, can_retry: z.boolean() });
export type MobileMoney = z.infer<typeof mobileMoneySchema>;
export const paymentSchema = z.object({
  mobile_money: mobileMoneySchema.nullable().optional(),
  order_id: text, payment_status: text,
  invoice: z.object({ invoice_number: text, status: text, total: int, amount_paid: int, amount_due: int, currency: text, due_at: text }),
  transaction: z.object({ public_id: text, status: text, amount: int, currency: text, paid_at: nullable, failed_at: nullable, refunded_at: nullable }).nullable(),
  refunds: z.array(z.object({ id: int, status: text, created_at: text, updated_at: text })),
});
export const orderDetail = z.object({
  order: orderRow.extend({ updated_at: text, terms: text, terms_digest: text, accepted_at: text }),
  actions: z.array(text), price: z.object({ rwf: int }).loose(), valid_until: text, payment: paymentSchema,
  requests: z.array(z.object({ id: int, operation: text, status: text })),
  business: businessSchema.nullable(),
  asset: z.object({ id: int, lifecycle: text, expires_at: nullable, dns: text, ssl: text, checked_at: nullable }).nullable(),
});
export const customerOrderDetail = orderDetail.extend({ price: priceSchema });
export const quoteSchema = z.object({
  id: z.uuid(), name: text, expires: text, years: z.literal(1), reserved: z.boolean(),
  terms: text.min(1), terms_digest: z.string().regex(/^[0-9a-f]{64}$/), price: priceSchema,
});
export const requoteSchema = quoteSchema.extend({ paid_rwf: int, resolution: text });
export const recoverySchema = z.object({
  id: z.uuid(), name: text, expires_at: text, purpose: text,
  order: z.object({ id: z.uuid(), rwf: int, status: text, payment: text, registration: text }).nullable(),
});
export const createdOrder = z.object({ id: z.uuid(), rwf: int.nonnegative(), status: text });
export const termsSchema = z.object({ version: text.min(1).max(60), digest: z.string().regex(/^[0-9a-f]{64}$/), body: text.min(1), effective_at: text });
export const capabilitySchema = z.object({
  mode: text, checkout: z.boolean(), settlement: z.boolean(), reason: nullable, payment_methods: z.array(text), payments: text,
  registration: text, auto_renew: text, renew: text.optional(), transfer_in: text.optional(), transfer_out: text.optional(), privacy: text.optional(), contacts: text,
  lock: text.optional(), nameservers: text.optional(), dns_writes: text, ssl_read: z.boolean(), ssl_issue: text, status_sync: z.boolean(), lookup_enabled: z.boolean(), live_purchases: z.boolean(),
  notifications: z.boolean(), channels: z.record(z.string(), text), last_probe: z.record(z.string(), z.unknown()).nullable(),
});
export const extensionSchema = z.object({
  extension: text, enabled: z.boolean(), checkout: z.boolean(), company_required: z.boolean(), countries: z.array(text), periods: z.array(int), provider_support: text, reason: nullable,
});
export const catalogSchema = z.object({ extensions: z.array(extensionSchema) });
export const assetRow = z.object({
  id: int, order_id: text, user_id: int, name: text, lifecycle: text, registered_at: text, expires_at: nullable, dns: text, ssl: text,
  certificate_expiry: nullable, checked_at: nullable, sync_error: nullable,
});
export const portfolioRow = assetRow.extend({ connection: text, website: nullable, auto_renew: z.boolean().nullable() });
export const dashboardSchema = z.object({
  total: int, active: int, expired: int, expiring: int, pending: int, failed: int, required_actions: int, pending_renewals: int, pending_refunds: int, verification_required: int,
});
export const overviewSchema = dashboardSchema.extend({ pending_payments: int, pending_registrations: int, connected: int, connecting: int });
export const actionRow = z.object({ id: text, domain: text, reason: nullable, actions: z.array(text) });
export const eventRow = z.object({ id: int, order_id: text, event: text, result: text, reason: nullable, created_at: text });
export const customerEventRow = eventRow.extend({ name: text });
export const requestRow = z.object({ id: int, order_id: text, operation: text, status: text, created_at: text, updated_at: text });
export const messageRow = z.object({ id: int, mine: z.boolean(), message: text, at: text });
export const billingRow = z.object({
  order_id: text, name: text, purpose: text, user_id: int, invoice_number: text, issued_at: text, due_at: text, subtotal: int, discount_amount: int, tax_amount: int,
  total: int, amount_due: int, amount_paid: int, currency: text, status: text, payment_reference: nullable, transaction_status: nullable, paid_at: nullable, refunded_at: nullable,
  receipt_number: nullable, line_items: z.array(z.object({ domain: text, years: int, amount: int, fee: int })),
});
export const statusSchema = z.object({ status: text });
export type OrderDetail = z.infer<typeof customerOrderDetail>;
export type Quote = z.infer<typeof quoteSchema>;
export type Capabilities = z.infer<typeof capabilitySchema>;
export type Extension = z.infer<typeof extensionSchema>;
