"use client";

import { useState } from "react";
import { z } from "zod";

import { countryName } from "../shared/countries";
import { formatDate, formatMoney } from "../shared/format";
import { statusSchema } from "../shared/schemas";
import { Confirm, Facts, Feedback, Field, Notice, Pager, Panel, QueryState, styles, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

const text = z.string();
const pendingOrder = z.object({
  id: text, name: text, rwf: z.number(), years: z.number(), user_id: z.number(), account_name: text, account_email: text, business: text.nullable(), paid_at: text, receipt: text,
  contact: z.object({ first: text, last: text, company: text, email: text, phone: text, address: text, city: text, state: text, postal: text, country: text }),
});
type PendingOrder = z.infer<typeof pendingOrder>;

function details(row: PendingOrder): [string, string][] {
  const { contact } = row;
  return [
    ["Domain", row.name], ["Period", `${row.years} year`], ["First name", contact.first], ["Last name", contact.last], ["Organisation", contact.company], ["Email", contact.email], ["Phone", contact.phone.replace(".", " ")],
    ["Street", contact.address], ["City", contact.city], ["Province or state", contact.state], ["Postal code", contact.postal], ["Country", `${countryName(contact.country)} (${contact.country})`],
  ];
}

function Copy({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState<"" | "Copied" | "Not copied">("");
  async function copy() {
    try { await navigator.clipboard.writeText(value); setState("Copied"); } catch { setState("Not copied"); }
    window.setTimeout(() => setState(""), 2_000);
  }
  return <button type="button" aria-label={`Copy ${label}`} className="ml-2 rounded border border-slate-300 px-2 py-0.5 text-xs font-semibold text-indigo-700 hover:bg-slate-50" onClick={() => void copy()}><span aria-live="polite">{state || "Copy"}</span></button>;
}

function Order({ row, onDone }: { row: PendingOrder; onDone: () => void }) {
  const [order, setOrder] = useState("");
  const [refund, setRefund] = useState("");
  const action = useDomainAction();
  const items = details(row);
  const all = items.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join("\n");
  const run = (operation: "post_api_admin_domains_orders_id_registered" | "post_api_admin_domains_orders_id_refunded", reference: string, success: string) =>
    void action.run(operation, statusSchema, { path: { id: row.id }, body: { reference } }, { success, onSuccess: onDone, onError: onDone });

  return <Panel title={row.name} description={`Paid ${formatMoney(row.rwf)} on ${formatDate(row.paid_at, true)}`} actions={<TextLink href={`/admin/domains/orders/${row.id}`}>Open order</TextLink>}>
    <Feedback error={action.error} notice={action.notice} />
    <Facts items={items.map(([label, value]) => [label, value ? <>{value}<Copy label={label.toLowerCase()} value={value} /></> : "Not given"])} />
    <div><button type="button" className={styles.secondary} onClick={() => void navigator.clipboard.writeText(all).catch(() => undefined)}>Copy all details</button></div>
    <Facts items={[["Vizo account", `${row.account_name} (${row.account_email})`], ["Receipt", row.receipt], ["Connect to business", row.business ?? "None"]]} />
    <div className="grid gap-6 border-t border-slate-200 pt-4 lg:grid-cols-2">
      <div className="space-y-3"><Field label="Openprovider order ID" hint="First register the domain at Openprovider, then enter its order ID here.">{(id, hint) => <input id={id} aria-describedby={hint} maxLength={60} autoComplete="off" className={styles.input} value={order} onChange={(event) => setOrder(event.target.value.trim())} />}</Field>
        <Confirm tone="primary" label="Mark as registered" confirmLabel="Yes, it is registered" disabled={action.busy || !/^[A-Za-z0-9._/-]{1,60}$/.test(order)} message={<>Is <strong className="break-all">{row.name}</strong> registered at Openprovider with order ID {order}? The customer gets the email “Your domain is active”.</>} onConfirm={() => run("post_api_admin_domains_orders_id_registered", order, `${row.name} is active.`)} /></div>
      <div className="space-y-3"><Field label="Refund reference" hint="First send the full amount back with Mulla or MoMo, then enter its reference here.">{(id, hint) => <input id={id} aria-describedby={hint} maxLength={60} autoComplete="off" className={styles.input} value={refund} onChange={(event) => setRefund(event.target.value.trim())} />}</Field>
        <Confirm label="Refund" confirmLabel="Yes, the money was sent back" disabled={action.busy || !/^[A-Za-z0-9._/-]{4,60}$/.test(refund)} message={<>Did you send {formatMoney(row.rwf)} back for <strong className="break-all">{row.name}</strong>? This button does not send money. It closes the order, and the customer gets a refund email.</>} onConfirm={() => run("post_api_admin_domains_orders_id_refunded", refund, "Refund recorded.")} /></div>
    </div>
  </Panel>;
}

/** Paid orders that a person must register at the registrar. */
export function PendingOrders() {
  const [page, setPage] = useState(1);
  const list = useDomainQuery("get_api_admin_domains_orders_pending", z.array(pendingOrder), { query: { page } });
  return <div className="space-y-6">
    <Notice>Register each domain within 24 hours. The oldest order is first. If the name is no longer available, send the money back and use “Refund”.</Notice>
    <button type="button" className={styles.secondary} disabled={list.loading} onClick={list.reload}>{list.loading ? "Checking…" : "Refresh"}</button>
    <QueryState query={list} empty="No paid orders are waiting."><div className="space-y-6">{list.data?.map((row) => <Order key={row.id} row={row} onDone={list.reload} />)}</div><Pager pagination={list.pagination} disabled={list.loading} onPage={setPage} /></QueryState>
  </div>;
}
