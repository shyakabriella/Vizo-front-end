/*
 * Mirrors App\Domains\Stage: every order state is a status/payment/registration triple.
 * Unknown combinations are reported as such and never mapped to success.
 */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export type OrderState = {
  status: string;
  payment: string;
  registration: string;
  connection: string;
  purpose: string;
  reason?: string | null;
};

export type StageInfo = { key: string; label: string; detail: string; tone: Tone; terminal: boolean };

const stage = (key: string, label: string, detail: string, tone: Tone, terminal: boolean): StageInfo =>
  ({ key, label, detail, tone, terminal });

const stages: Record<string, StageInfo> = {
  "pending/pending/pending": stage("draft", "Payment not started", "Pay before the quotation expires to continue.", "warning", false),
  "awaiting_payment/pending/pending": stage("payment_pending", "Payment pending", "We are waiting for the payment provider to confirm this payment.", "info", false),
  "expired/pending/pending": stage("expired", "Expired", "The quotation expired before payment. Nothing was charged for this order.", "neutral", true),
  "failed/failed/pending": stage("payment_failed", "Payment failed", "The payment was not completed. Request a new quotation to try again.", "danger", true),
  "processing/paid/pending": stage("payment_verified", "Paid - waiting for registration", "Payment received. Your domain will be registered within 24 hours. Do not pay again.", "info", false),
  "processing/paid/submitted": stage("registration_processing", "Registration processing", "The registration was sent to the registrar and is not confirmed yet.", "info", false),
  "action_required/paid/held": stage("held", "Your decision is needed", "Payment is held because availability, price or eligibility changed before registration.", "warning", true),
  "manual_review/paid/unverified": stage("manual_review", "Manual review", "Vizo is checking the result with the registrar before confirming ownership.", "warning", true),
  "manual_review/paid/failed": stage("registration_failed", "Registration failed", "The registrar rejected this registration. You can request a refund.", "danger", true),
  "completed/paid/registered": stage("registered", "Registration confirmed", "Your domain is active and registered in your name.", "success", true),
  "manual_review/paid/manual_renewal": stage("renewal_processing", "Renewal processing", "Payment is verified. The new expiry date is not confirmed yet.", "info", false),
  "completed/paid/renewed": stage("renewed", "Renewal confirmed", "The registrar confirmed the new expiry date.", "success", true),
  "refunded/refunded/failed": stage("refunded", "Refunded", "This payment was refunded.", "neutral", true),
  "refunded/refunded/held": stage("refunded", "Refunded", "This payment was refunded.", "neutral", true),
};

/** A transfer uses the same states as a registration, in other words. */
const transferStages: Record<string, Pick<StageInfo, "label" | "detail">> = {
  payment_verified: { label: "Payment verified", detail: "Your payment is confirmed. The transfer has not been requested yet." },
  registration_processing: { label: "Transfer in progress", detail: "The transfer was requested. It normally takes five to seven days. Your website and email keep working. If your current registrar sends you an email, approve the transfer." },
  registration_failed: { label: "Transfer failed", detail: "The transfer was refused. Your domain stays at your current registrar. You can request a refund, check the transfer code and unlock the domain, then try again." },
  registered: { label: "Transfer confirmed", detail: "The domain is now managed at Vizo." },
};

export function orderStage(order: OrderState): StageInfo {
  const found = stages[`${order.status}/${order.payment}/${order.registration}`];
  if (found && order.purpose === "transfer" && transferStages[found.key]) return { ...found, ...transferStages[found.key] };
  if (!found) return stage("unknown", "Status needs review", "This status is not recognised. Contact Vizo support before paying again.", "warning", true);
  if (found.key === "manual_review" && order.reason === "registrar_action_required") {
    return { ...found, key: "registrar_action", label: "Registrar action required", detail: "The registrar needs more information before completing this registration." };
  }
  return found;
}

const connections: Record<string, { label: string; tone: Tone }> = {
  none: { label: "Not requested", tone: "neutral" },
  requested: { label: "Website connection pending", tone: "info" },
  verification_required: { label: "Ownership verification pending", tone: "warning" },
  dns_required: { label: "DNS configuration pending", tone: "warning" },
  tls_required: { label: "SSL pending", tone: "warning" },
  connected: { label: "Connected", tone: "success" },
  disconnected: { label: "Disconnected", tone: "neutral" },
};

export function connectionState(value: string) {
  return connections[value] ?? { label: "Status needs review", tone: "warning" as Tone };
}

/** Poll only while the backend can still move the order without customer input. */
export function shouldPoll(order: OrderState): boolean {
  const current = orderStage(order);
  if (current.key === "draft") return false;
  return !current.terminal || (current.key === "registered" && order.connection === "requested");
}

export type Step = { label: string; state: "done" | "current" | "waiting" | "failed" };

export function orderSteps(order: OrderState, ssl?: string | null): Step[] {
  const key = orderStage(order).key;
  const paid = order.payment === "paid" || order.payment === "refunded";
  const registered = key === "registered" || key === "renewed";
  const failed = ["registration_failed", "refunded"].includes(key);
  const steps: Step[] = [
    { label: "Order created", state: "done" },
    { label: "Payment verified", state: paid ? "done" : ["payment_failed", "expired"].includes(key) ? "failed" : "current" },
    {
      label: order.purpose === "renewal" ? "Renewal confirmed" : order.purpose === "transfer" ? "Transfer confirmed" : "Registration confirmed",
      state: registered ? "done" : failed ? "failed" : paid ? "current" : "waiting",
    },
  ];
  if (order.purpose !== "renewal" && order.connection !== "none") {
    const rank = ["requested", "verification_required", "dns_required", "tls_required", "connected"].indexOf(order.connection);
    const progress = (needed: number): Step["state"] => !registered || rank < 0 ? "waiting" : rank > needed ? "done" : rank === needed ? "current" : "waiting";
    steps.push(
      { label: "Website ownership verified", state: rank === 0 && registered ? "current" : progress(1) },
      { label: "DNS verified", state: progress(2) },
      { label: "SSL verified", state: order.connection === "connected" ? "done" : progress(3) },
    );
  } else if (order.purpose === "registration" && registered && ssl) {
    steps.push({ label: "SSL certificate", state: ssl === "active" ? "done" : "waiting" });
  }
  return steps;
}

export function toneFor(value: string | null | undefined): Tone {
  if (!value) return "neutral";
  if (["active", "completed", "paid", "succeeded", "registered", "renewed", "connected", "confirmed", "delivered", "stored", "zone_active", "verified", "enabled", "automatic", "resolved", "ok", "opened"].includes(value)) return "success";
  if (["failed", "expired", "refund_failed", "suspended", "declined", "blocked", "unavailable", "error", "refused", "offline", "empty"].includes(value)) return "danger";
  if (["manual_review", "action_required", "verification_required", "expiry_risk", "unverified", "held", "information_required", "escalated", "unknown", "redemption_period", "pending_delete", "low", "alert", "paused", "busy", "delegation_pending"].includes(value)) return "warning";
  if (["processing", "pending", "awaiting_payment", "submitted", "reviewing", "refunding", "scheduled", "sending", "open", "requested"].includes(value)) return "info";
  return "neutral";
}

const actionLabels: Record<string, string> = {
  pay: "Pay for this order",
  await_verification: "Waiting for payment verification",
  requote: "Review the updated price",
  request_refund: "Request a refund",
  contact_support: "Contact support",
  await_renewal: "Waiting for renewal confirmation",
  renew: "Renewal available",
  renew_soon: "Renew soon",
  transfer_request: "Transfer available on request",
  manage: "Manage domain",
  await_refund: "Refund in progress",
  check_configuration: "Check domain configuration",
  provide_information: "Vizo needs more information",
  resume_checkout: "Resume payment",
  verification_required: "Verify website ownership",
  dns_required: "Complete DNS configuration",
  tls_required: "Waiting for SSL",
};

export const actionLabel = (value: string) => actionLabels[value] ?? value.replaceAll("_", " ");

const events: Record<string, string> = {
  order: "Order", checkout: "Checkout", payment: "Payment", preflight: "Final availability check", submission: "Sent to the registrar", registration: "Registration", refund: "Refund", refund_failed: "Refund",
  renewal: "Renewal", renewal_quote: "Renewal price", renewal_reminder: "Renewal reminder", renew: "Renewal request", transfer: "Transfer request", contacts: "Owner correction", lock: "Transfer lock", privacy: "Registration privacy",
  auto_renew: "Automatic renewal", nameservers: "Nameservers", contact: "Contact details", transfer_code: "Transfer code", address: "Owner address", access: "Shared access", expiration: "Expiry", sync_error: "Provider status", ssl: "SSL certificate", dns: "DNS", zone: "DNS zone", support: "Support message", website: "Website connection",
};

/** Plain words for a history entry. Record numbers stay out of the text. */
export function eventText(value: string): string {
  const [, method] = /^dns\.(post|put|delete)\./.exec(value) ?? [];
  if (method) return { post: "DNS record added", put: "DNS record changed", delete: "DNS record deleted" }[method]!;
  if (value.startsWith("website.")) return "Website connection";
  return events[value] ?? `${value.charAt(0).toUpperCase()}${value.slice(1).replace(/[_.]+/g, " ")}`;
}

/** Messages without their own template arrive as "name — event — status" codes. */
export function messageText(body: string): string {
  const [, name, event, state] = /^(\S+) — ([a-z][a-z0-9_.]*) — ([a-z_]+)$/.exec(body) ?? [];
  return name ? `${eventText(event)} for ${name}: ${state.replaceAll("_", " ")}.` : body;
}

const reasons: Record<string, string> = {
  reconfirm_availability_or_price: "Availability or price changed before registration.",
  not_registered: "The domain could not be registered.",
  reconfirm_renewal: "The renewal quotation expired before payment was verified.",
  renewal_pending: "Waiting for the registrar to confirm the new expiry date.",
  registrar_rejected: "The registrar rejected this order.",
  registrar_no_record: "The registrar did not receive this order. You can request a refund.",
  registrar_action_required: "The registrar needs more information.",
  ownership_unconfirmed: "The registrar has not confirmed the owner yet.",
  registration_timeout: "The registrar did not confirm in time.",
  business_not_eligible: "The selected business can no longer be connected.",
};

export const reasonText = (value: string | null | undefined) =>
  value ? reasons[value] ?? humanReason(value) : null;

function humanReason(value: string) {
  return /^[a-z0-9_]+$/.test(value) ? `${value.charAt(0).toUpperCase()}${value.slice(1).replaceAll("_", " ")}.` : null;
}
