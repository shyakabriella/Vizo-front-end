"use client";

import { z } from "zod";

import type { MullaProvider } from "@/lib/mulla-payment";
import { formatDate, formatMoney, parseTime } from "../shared/format";
import { capabilitySchema, type OrderDetail } from "../shared/schemas";
import { paymentPage } from "../shared/payment";
import { orderStage } from "../shared/status";
import { Badge, Confirm, Facts, Feedback, Notice, Panel, QueryState, styles } from "../shared/ui";
import { useDomainAction, useDomainQuery, useNow } from "../shared/use-domain";
import { Countdown } from "./domain-quotation";
import { MobileMoneyForm, MobileMoneyStatus } from "./mobile-money";

const initiated = z.object({ reference: z.string(), method: z.string().optional(), redirect_url: z.string().optional() });

/** Only methods this interface can complete. Others stay visible as unavailable. */
const methods: Record<string, string> = { fixture: "Vizo test payment (no money moves)", pawapay: "MTN MoMo or Airtel Money", mulla: "MTN MoMo or Airtel Money" };

export function PaymentPanel({ detail, onChange }: { detail: OrderDetail; onChange: () => void }) {
  const { order, payment } = detail;
  const { invoice, transaction } = payment;
  const now = useNow();
  const action = useDomainAction();
  const draft = orderStage(order).key === "draft";
  const resumable = order.status === "awaiting_payment" && detail.actions.includes("resume_checkout");
  const mobile = payment.mobile_money ?? null;
  const again = order.status === "awaiting_payment" && mobile?.can_retry === true;
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema, {}, { enabled: draft || resumable || again });
  const method = capabilities.data?.checkout ? capabilities.data.payment_methods.find((item) => item in methods) : undefined;
  const open = draft && invoice.status === "open" && parseTime(detail.valid_until) > now;

  function started(data: z.infer<typeof initiated>) {
    const page = paymentPage(data.redirect_url);
    if (page) window.location.assign(page);
    else onChange();
  }

  function resume() {
    void action.run("post_api_domains_orders_id_payment_resume", initiated, { path: { id: order.id } }, {
      success: "Opening your payment page.", onSuccess: started, onError: onChange,
    });
  }

  function payByPhone(provider: MullaProvider, phone: string) {
    // The amount is what the customer saw. The server still charges its own invoice.
    void action.run("post_api_domains_orders_id_payment", initiated, { path: { id: order.id }, body: { provider, phone_number: phone, amount: invoice.amount_due } }, { onSuccess: onChange, onError: onChange });
  }

  const form = <MobileMoneyForm name={order.name} amount={formatMoney(invoice.amount_due, invoice.currency)} busy={action.busy} retry={again} onPay={payByPhone} />;

  function pay() {
    // The amount and currency are never sent: the server charges its own invoice.
    void action.run("post_api_domains_orders_id_payment", initiated, { path: { id: order.id } }, {
      success: "Payment started. This page updates when it is verified.", onSuccess: started, onError: onChange,
    });
  }

  return <Panel title="Invoice and payment">
    <Facts items={[
      ["Invoice", invoice.invoice_number], ["Invoice status", <Badge key="i" value={invoice.status} />], ["Total", formatMoney(invoice.total, invoice.currency)],
      ["Amount due", formatMoney(invoice.amount_due, invoice.currency)], ["Paid", formatMoney(invoice.amount_paid, invoice.currency)], ["Payment", transaction ? <Badge key="t" value={transaction.status} /> : "Not started"],
      ...(transaction?.paid_at ? [["Verified on", formatDate(transaction.paid_at, true)] as [string, string]] : []),
      ...(transaction ? [["Payment reference", transaction.public_id] as [string, string]] : []),
      ...payment.refunds.map((refund) => [`Refund ${refund.id}`, <Badge key={refund.id} value={refund.status} />] as [string, React.ReactNode]),
    ]} />
    <Feedback error={action.error} notice={action.notice} />
    {draft && !open && <Notice tone="warning">The time to pay for this order has ended. Nothing was charged. Search again to get a new quotation.</Notice>}
    {open && <QueryState query={capabilities}>
      <p className="text-sm text-slate-600">Pay within <Countdown expires={detail.valid_until} now={now} /> to keep this price.</p>
      {method === "mulla" ? form : method ? <div className="flex flex-wrap items-center gap-3"><Confirm tone="primary" label={action.busy ? "Starting payment…" : `Pay ${formatMoney(invoice.amount_due, invoice.currency)}`} disabled={action.busy}
        confirmLabel="Start payment" message={<>Pay {formatMoney(invoice.amount_due, invoice.currency)} for <strong className="break-all">{order.name}</strong> using: {methods[method]}. Registration starts only after payment is verified.</>} onConfirm={pay} /></div>
        : <Notice tone="warning">{capabilities.data?.payment_methods.includes("stripe_test") ? "Card entry is not available in this version, so this order cannot be paid here." : "Online payment for domains is not open yet. Nothing has been charged."}</Notice>}
    </QueryState>}
    {mobile && <div aria-live="polite"><MobileMoneyStatus payment={mobile} /></div>}
    {again && <QueryState query={capabilities}><p className="text-sm text-slate-600">Pay within <Countdown expires={detail.valid_until} now={now} /> to keep this price.</p>
      {method === "mulla" ? form : <Notice tone="warning">Online payment is closed at this moment. Nothing was charged.</Notice>}</QueryState>}
    {order.status === "awaiting_payment" && !mobile && <Notice>Do not pay again if you already approved the payment on your phone. If you leave this page, the payment status is kept here.</Notice>}
    {resumable && method === "pawapay" && <button type="button" className={styles.secondary} disabled={action.busy} onClick={resume}>{action.busy ? "Opening…" : "Return to payment page"}</button>}
  </Panel>;
}
