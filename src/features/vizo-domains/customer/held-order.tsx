"use client";

import { useState } from "react";
import { z } from "zod";

import { formatMoney, parseTime } from "../shared/format";
import { requestRow, requoteSchema, termsSchema, type OrderDetail } from "../shared/schemas";
import { Confirm, Feedback, Notice, Panel, styles } from "../shared/ui";
import { useDomainAction, useDomainQuery, useNow } from "../shared/use-domain";
import { Countdown, PriceBreakdown } from "./domain-quotation";

/** Paid order held before registration: accept an equal-price quotation, or ask for the money back. */
export function HeldOrder({ detail, onChange }: { detail: OrderDetail; onChange: () => void }) {
  const [quote, setQuote] = useState<z.infer<typeof requoteSchema> | null>(null);
  const [accepted, setAccepted] = useState(false);
  const now = useNow();
  const action = useDomainAction();
  const canRequote = detail.actions.includes("requote");
  const canRefund = detail.actions.includes("request_refund");
  const terms = useDomainQuery("get_api_domains_terms", termsSchema, {}, { enabled: canRequote });
  const id = detail.order.id;
  if (!canRequote && !canRefund) return null;
  const usable = quote !== null && parseTime(quote.expires) > now;

  return <Panel title="Choose what happens next" description="Your payment is recorded and has not been used for a registration.">
    <Feedback error={action.error} notice={action.notice} />
    {quote && <div className="space-y-3 rounded-xl bg-slate-50 p-4"><PriceBreakdown price={quote.price} />
      <p className="text-sm">You paid {formatMoney(quote.paid_rwf)}. {usable ? <>Valid for <Countdown expires={quote.expires} now={now} />.</> : "This quotation expired."}</p>
      {quote.resolution === "reconfirm" ? <>
        <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-1" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>I accept this quotation under the same registration terms ({terms.data?.version}).</span></label>
        <button type="button" className={styles.primary} disabled={!usable || !accepted || !terms.data || action.busy} onClick={() => terms.data && void action.run("post_api_domains_orders_id_reconfirm", z.object({ id: z.string(), status: z.string() }),
          { path: { id }, body: { quote: quote.id, accepted: true, terms_digest: terms.data.digest } }, { success: "Confirmed. Registration will continue without another payment.", onSuccess: onChange, onError: onChange })}>Continue registration</button>
      </> : <Notice tone="warning">The price has changed. Request a refund, then place a new order at the current price.</Notice>}
    </div>}
    <div className="flex flex-wrap gap-3">
      {canRequote && <button type="button" className={styles.secondary} disabled={action.busy} onClick={() => { setAccepted(false); void action.run("post_api_domains_orders_id_requote", requoteSchema, { path: { id } }, { onSuccess: setQuote }); }}>Check current price</button>}
      {canRefund && <Confirm label="Request a refund" confirmLabel="Send refund request" disabled={action.busy} message={<>Ask Vizo to refund {formatMoney(detail.order.rwf)} for <strong className="break-all">{detail.order.name}</strong>? This order will not be registered while the request is open.</>}
        onConfirm={() => void action.run("post_api_domains_orders_id_requests", requestRow, { path: { id }, body: { operation: "refund" } }, { success: "Refund request sent. Vizo reviews it before any money is returned.", onSuccess: onChange, onError: onChange })} />}
    </div>
  </Panel>;
}
