"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { daysUntil, formatDate, parseTime } from "../shared/format";
import { createdOrder, priceSchema, quoteSchema, requestRow, termsSchema } from "../shared/schemas";
import { Facts, Feedback, Notice, Panel, QueryState, styles } from "../shared/ui";
import { useDomainAction, useDomainQuery, useNow } from "../shared/use-domain";
import { Countdown, PriceBreakdown } from "./domain-quotation";

export const renewalSchema = z.object({ manual: z.boolean(), auto_renew: z.boolean().nullable(), order: z.string(), current_quote: z.object({ id: z.uuid(), price: priceSchema, expires_at: z.string().nullable() }).nullable() });

export function RenewalPanel({ asset, expires, active }: { asset: number; expires: string | null; active: boolean }) {
  const router = useRouter();
  const now = useNow();
  const [accepted, setAccepted] = useState(false);
  const query = useDomainQuery("get_api_my_domains_asset_renewal", renewalSchema, { path: { asset } });
  const terms = useDomainQuery("get_api_domains_terms", termsSchema);
  const action = useDomainAction();
  const quote = query.data?.current_quote;
  const usable = quote?.expires_at ? parseTime(quote.expires_at) > now : false;
  const days = daysUntil(expires, now);

  return <Panel title="Renewal" actions={<button type="button" className={styles.secondary} disabled={query.loading} onClick={query.reload}>Check for a quotation</button>}>
    <Facts items={[["Expires", formatDate(expires)], ["Time left", days === null ? "Not available" : days >= 0 ? `${days} days` : "Expired"], ["Automatic renewal", query.data?.manual === false ? "Off. You decide and pay each year" : query.data?.auto_renew === null || query.data === null ? "Not reported by the registrar" : query.data.auto_renew ? "On at the registrar" : "Off"]]} />
    <Feedback error={action.error} notice={action.notice} />
    <QueryState query={query}>
      {quote && usable ? <div className="space-y-4 rounded-xl bg-slate-50 p-4"><PriceBreakdown price={quote.price} label="Renewal, 1 year" /><p className="text-sm">Valid for <Countdown expires={quote.expires_at ?? ""} now={now} />. The domain is renewed for one year after payment and registrar confirmation.</p>
        <QueryState query={terms}><details className="text-sm"><summary className="cursor-pointer font-medium">Read the terms ({terms.data?.version})</summary><p className="mt-2 whitespace-pre-wrap">{terms.data?.body}</p></details>
          <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-1" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>I accept these terms for the renewal.</span></label></QueryState>
        <button type="button" className={styles.primary} disabled={!accepted || !terms.data || action.busy || !active} onClick={() => terms.data && void action.run("post_api_my_domains_asset_renewal", createdOrder, { path: { asset }, body: { quote: quote.id, accepted: true, terms: terms.data.version, terms_digest: terms.data.digest } }, { onSuccess: (data) => router.push(`/dashboard/domains/orders/${data.id}`), onError: (_, outcome) => { if (outcome === "uncertain") action.setError("The renewal order may have been created. Check your orders before trying again."); } })}>{action.busy ? "Creating renewal order…" : "Create renewal order"}</button>
      </div> : query.data && !query.data.manual ? <>
        <p className="text-sm text-slate-600">Get today&apos;s price, accept it and pay. The domain is then renewed for one more year, normally within minutes. Vizo never charges you automatically.</p>
        <button type="button" className={styles.primary} disabled={action.busy || !active} onClick={() => void action.run("post_api_my_domains_asset_renewal_price", quoteSchema, { path: { asset } }, { onSuccess: () => { setAccepted(false); query.reload(); } })}>{action.busy ? "Getting the price…" : "Get renewal price"}</button>
      </> : query.data && <>
        <p className="text-sm text-slate-600">Vizo confirms each renewal price with the registrar. Ask for a quotation, then return here when you are notified. Renewals are never charged automatically.</p>
        <button type="button" className={styles.secondary} disabled={action.busy || !active} onClick={() => query.data && void action.run("post_api_domains_orders_id_requests", requestRow, { path: { id: query.data.order }, body: { operation: "renew" } }, { success: "Renewal quotation requested." })}>Request a renewal quotation</button>
      </>}
      {!active && <Notice tone="warning">This domain is not active, so it cannot be renewed here. Contact Vizo support. Recovery options and fees depend on the registry.</Notice>}
    </QueryState>
  </Panel>;
}
