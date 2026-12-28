"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, formatMoney, humanize } from "../shared/format";
import { Badge, Confirm, Facts, Feedback, Field, Notice, Pager, Panel, QueryState, RowList, Stats, styles, Table, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

const nullable = z.string().nullable();
const registrar = z.object({
  provider: z.string(), label: z.string(), current: z.boolean(), environment: z.enum(["sandbox", "live"]), configured: z.boolean(),
  can: z.object({ register: z.boolean(), renew: z.boolean(), transfer: z.boolean(), nameservers: z.boolean(), balance: z.boolean() }),
  sales_enabled: z.boolean(), low_balance: nullable, safety_reserve: nullable, balance: nullable, currency: nullable, reserved: nullable, free: nullable, balance_at: nullable,
  level: z.enum(["ok", "low", "empty", "unknown"]), health: z.enum(["ok", "error", "unknown", "not_configured"]), last_ok_at: nullable, last_error: nullable, last_error_at: nullable,
});
type Registrar = z.infer<typeof registrar>;
const sums = { orders: z.number(), paid_rwf: z.number(), tax_rwf: z.number(), cost_rwf: z.number(), fees_rwf: z.number(), margin_rwf: z.number() };
const finance = z.object({
  from: z.string(), total: z.object(sums), groups: z.array(z.object({ extension: z.string(), purpose: z.string(), ...sums })),
  operations: z.object({ pending_orders: z.number(), paid_waiting: z.number(), needs_customer: z.number(), needs_review: z.number(), failed_registrations: z.number(), failed_waiting_refund: z.number(), renewals_in_progress: z.number(), transfers_in_progress: z.number(), expiring_30_days: z.number(), expired: z.number() }),
});
const line = z.object({ order_id: z.string(), name: z.string(), purpose: z.string(), completed_at: z.string(), paid_rwf: z.number(), tax_rwf: z.number(), cost_usd: nullable, cost_confirmed: z.boolean(), cost_rwf: z.number(), fees_rwf: z.number(), margin_rwf: z.number(), margin_percent: z.number() });
const difference = z.object({ issue: z.enum(["charge_without_order", "order_without_charge", "cost_difference"]), account: z.string(), name: z.string(), order_id: nullable, expected_usd: nullable, charged_usd: nullable, at: nullable });
const expense = z.object({ id: z.number(), account: z.string(), action: z.string(), subject: z.string(), amount: z.string(), currency: z.string(), charged_at: z.string(), order_id: nullable });
const event = z.object({ id: z.number(), account: z.string(), event: z.string(), result: z.string(), detail: nullable, created_at: z.string() });

const usd = (value: string | null) => value === null ? "Not known" : `${value} USD`;
const amount = /^\d{1,6}(?:\.\d{1,2})?$/;
const health: Record<Registrar["health"], string> = { ok: "Connected", error: "Connection problem", unknown: "Not checked yet", not_configured: "Sign-in details missing" };
const issues: Record<z.infer<typeof difference>["issue"], string> = { charge_without_order: "Charge without a Vizo order", order_without_charge: "Order without a registrar charge", cost_difference: "Different price charged" };
const orderLink = (id: string, name: string) => <TextLink href={`/admin/domains/orders/${id}`}>{name}</TextLink>;

/** Registrar account, costs, margins and the comparison with the registrar's own records. */
export function RegistrarDashboard() {
  const accounts = useDomainQuery("get_api_admin_domains_registrars", z.object({ providers: z.array(registrar) }));
  const [days, setDays] = useState(30);
  const [compared, setCompared] = useState(0);
  const providers = [...accounts.data?.providers ?? []].sort((a, b) => Number(b.current) - Number(a.current));
  return <div className="space-y-6">
    <QueryState query={accounts}>{providers.map((item) => <Account key={item.provider} item={item} reload={accounts.reload} />)}</QueryState>
    <div className="max-w-xs"><Field label="Period for the figures below">{(id) => <select id={id} className={styles.input} value={days} onChange={(change) => setDays(Number(change.target.value))}>{[7, 30, 90, 365].map((value) => <option key={value} value={value}>Last {value} days</option>)}</select>}</Field></div>
    <Work key={`work-${compared}`} days={days} />
    <Orders key={`orders-${days}-${compared}`} days={days} />
    <Reconciliation onCompared={() => setCompared((value) => value + 1)} provider={providers.find((item) => item.current && item.can.balance && item.configured)?.provider} />
    <Expenses key={`expenses-${compared}`} />
    <Events />
  </div>;
}

function Account({ item, reload }: { item: Registrar; reload: () => void }) {
  const action = useDomainAction();
  const abilities = ([["register", "registration"], ["renew", "renewal"], ["transfer", "transfer to Vizo"], ["nameservers", "nameservers"], ["balance", "balance"]] as const).filter(([key]) => item.can[key]).map(([, label]) => label);
  return <Panel title={item.label} description={item.current ? "New domains are bought here." : "Not used for new domains. Existing domains stay with their registrar."}
    actions={<span className="flex flex-wrap gap-2"><Badge label={item.environment === "live" ? "Live account" : "Test account"} tone={item.environment === "live" ? "info" : "neutral"} /><Badge value={item.health} label={health[item.health]} />{item.can.balance && !item.sales_enabled && <Badge value="paused" label="Sales paused" />}</span>}>
    <Feedback error={action.error} notice={action.notice} />
    {item.current && !item.configured && <Notice tone="warning">The sign-in details are not set on the server. They can only be entered there, never on this page.</Notice>}
    {item.can.balance && item.configured && item.level === "empty" && <Notice tone="danger">The free balance is used up. New orders are stopped until you add money at {item.label}.</Notice>}
    {item.can.balance && item.level === "low" && <Notice tone="warning">The free balance is below your warning level of {usd(item.low_balance)}. Add money at {item.label} soon.</Notice>}
    {item.can.balance && <Stats items={[["Balance", usd(item.balance)], ["Promised to open orders", usd(item.reserved)], ["Safety reserve", usd(item.safety_reserve)], ["Free for new orders", usd(item.free)]]} />}
    <Facts items={[...(item.can.balance ? [["Balance read", item.balance_at ? formatDate(item.balance_at, true) : "Never"] as [string, string]] : []), ["Last successful answer", item.last_ok_at ? formatDate(item.last_ok_at, true) : "Not recorded"], ["Last problem", item.last_error ? `${humanize(item.last_error)}, ${formatDate(item.last_error_at, true)}` : "None"], ["Works automatically", abilities.join(", ")]]} />
    {item.can.balance && <><button type="button" className={styles.secondary} disabled={action.busy || !item.configured} onClick={() => void action.run("post_api_admin_domains_registrars_provider_refresh", registrar, { path: { provider: item.provider } }, { onSuccess: (data) => { if (data.health === "error") action.setError("The registrar did not give a balance. The last known balance is shown."); else action.setNotice("Balance updated."); reload(); }, onError: reload })}>{action.busy ? "Reading…" : "Read balance now"}</button>
      <Settings key={`${item.sales_enabled}-${item.low_balance}-${item.safety_reserve}`} item={item} reload={reload} /></>}
  </Panel>;
}

function Settings({ item, reload }: { item: Registrar; reload: () => void }) {
  const action = useDomainAction();
  const [form, setForm] = useState({ sales_enabled: item.sales_enabled, low_balance: item.low_balance ?? "", safety_reserve: item.safety_reserve ?? "" });
  const changed = form.sales_enabled !== item.sales_enabled || form.low_balance !== item.low_balance || form.safety_reserve !== item.safety_reserve;
  const valid = amount.test(form.low_balance) && amount.test(form.safety_reserve);
  return <details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Sales and balance limits</summary><div className="mt-4 space-y-4">
    <Feedback error={action.error} notice={action.notice} />
    <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.sales_enabled} onChange={(change) => setForm({ ...form, sales_enabled: change.target.checked })} />Allow new orders with this registrar</label>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Warn below (USD)" hint="Administrators get one message a day while the free balance is below this amount.">{(id, hint) => <input id={id} aria-describedby={hint} inputMode="decimal" maxLength={9} className={styles.input} value={form.low_balance} onChange={(change) => setForm({ ...form, low_balance: change.target.value.trim() })} />}</Field>
      <Field label="Safety reserve (USD)" hint="This part of the balance is never used for new orders.">{(id, hint) => <input id={id} aria-describedby={hint} inputMode="decimal" maxLength={9} className={styles.input} value={form.safety_reserve} onChange={(change) => setForm({ ...form, safety_reserve: change.target.value.trim() })} />}</Field></div>
    <Confirm tone="primary" label="Save limits" confirmLabel="Save" disabled={!changed || !valid || action.busy} message={form.sales_enabled === item.sales_enabled ? "Save these limits?" : form.sales_enabled ? `Allow new orders with ${item.label}?` : `Pause new orders with ${item.label}? Orders that are already paid continue.`}
      onConfirm={() => void action.run("put_api_admin_domains_registrars_provider", registrar, { path: { provider: item.provider }, body: form }, { success: "Saved.", onSuccess: reload })} /></div></details>;
}

function Work({ days }: { days: number }) {
  const query = useDomainQuery("get_api_admin_domains_finance", finance, { query: { days } });
  const data = query.data;
  return <>
    <Panel title="Orders and renewals now" actions={<TextLink href="/admin/domains/orders">All orders</TextLink>}><QueryState query={query}>{data && <Facts columns="grid-cols-2 lg:grid-cols-5" items={[
      ["Waiting for payment", data.operations.pending_orders], ["Paid, in progress", data.operations.paid_waiting], ["Waiting for the customer", data.operations.needs_customer], ["Needs your review", data.operations.needs_review], [`Failed, last ${days} days`, data.operations.failed_registrations],
      ["Failed, not refunded", data.operations.failed_waiting_refund], ["Renewals in progress", data.operations.renewals_in_progress], ["Transfers in progress", data.operations.transfers_in_progress], ["Expire within 30 days", data.operations.expiring_30_days], ["Expired", data.operations.expired]]} />}</QueryState></Panel>
    <Panel title="Costs and margin" description={`Completed orders of the last ${days} days. Margin is the paid amount without tax, minus the registrar cost and the planned payment and currency costs.`}><QueryState query={query}>{data && <>
      <Stats items={[["Completed orders", data.total.orders], ["Paid by customers", formatMoney(data.total.paid_rwf)], ["Tax", formatMoney(data.total.tax_rwf)], ["Registrar cost", formatMoney(data.total.cost_rwf)], ["Payment and currency", formatMoney(data.total.fees_rwf)], ["Margin", formatMoney(data.total.margin_rwf)]]} />
      {data.groups.length > 0 && <Table caption="Margin by extension" rows={data.groups} rowKey={(row) => `${row.extension}/${row.purpose}`} columns={[{ label: "Extension", cell: (row) => `.${row.extension}` }, { label: "Type", cell: (row) => humanize(row.purpose) }, { label: "Orders", cell: (row) => row.orders }, { label: "Paid", cell: (row) => formatMoney(row.paid_rwf) }, { label: "Tax", cell: (row) => formatMoney(row.tax_rwf) }, { label: "Cost", cell: (row) => formatMoney(row.cost_rwf) }, { label: "Payment and currency", cell: (row) => formatMoney(row.fees_rwf) }, { label: "Margin", cell: (row) => formatMoney(row.margin_rwf) }]} />}
      <p className="text-xs text-slate-600">Payment and currency costs are the percentages from the approved price, not the bill of the payment company. Refunds and registrar membership fees are not included.</p></>}</QueryState></Panel>
  </>;
}

function Orders({ days }: { days: number }) {
  const [page, setPage] = useState(1);
  const query = useDomainQuery("get_api_admin_domains_finance_orders", z.array(line), { query: { days, page } });
  return <Panel title="Margin of each order"><QueryState query={query} empty="No completed orders in this period.">
    <RowList wide caption="Margin of each order" rows={query.data ?? []} rowKey={(row) => row.order_id} columns={[
      { label: "Domain", cell: (row) => orderLink(row.order_id, row.name) }, { label: "Type", cell: (row) => humanize(row.purpose) }, { label: "Completed", cell: (row) => formatDate(row.completed_at) }, { label: "Paid", cell: (row) => formatMoney(row.paid_rwf) },
      { label: "Registrar cost", cell: (row) => <>{usd(row.cost_usd)}<span className="block text-xs text-slate-600">{row.cost_confirmed ? "Charged by the registrar" : "Quoted, not yet compared"}</span></> },
      { label: "Payment and currency", cell: (row) => formatMoney(row.fees_rwf) },
      { label: "Margin", cell: (row) => <span className={row.margin_rwf < 0 ? "font-semibold text-red-700" : undefined}>{formatMoney(row.margin_rwf)} ({row.margin_percent}%)</span> }]} />
    <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} /></QueryState></Panel>;
}

function Reconciliation({ provider, onCompared }: { provider?: string; onCompared: () => void }) {
  const [page, setPage] = useState(1);
  const query = useDomainQuery("get_api_admin_domains_finance_reconciliation", z.array(difference), { query: { page } });
  const action = useDomainAction();
  return <Panel title="Compare with the registrar" description="Vizo compares the registrar's charges with its own orders every night. Differences are only shown. Nothing is paid or refunded automatically."
    actions={provider && <button type="button" className={styles.secondary} disabled={action.busy} onClick={() => void action.run("post_api_admin_domains_registrars_provider_compare", z.object({ charges: z.number(), issues: z.number() }), { path: { provider } }, { onSuccess: (data) => { action.setNotice(`${data.charges} registrar charges read. ${data.issues} differences.`); query.reload(); onCompared(); } })}>{action.busy ? "Comparing…" : "Compare now"}</button>}>
    <Feedback error={action.error} notice={action.notice} />
    <QueryState query={query} empty="No differences found."><RowList wide caption="Differences" rows={query.data ?? []} rowKey={(row) => [row.issue, row.account, row.name, row.order_id, row.at, row.charged_usd].join("|")} columns={[
      { label: "Domain", cell: (row) => row.order_id ? orderLink(row.order_id, row.name) : row.name }, { label: "Difference", cell: (row) => issues[row.issue] }, { label: "Expected", cell: (row) => row.expected_usd ? usd(row.expected_usd) : "None" }, { label: "Charged", cell: (row) => row.charged_usd ? usd(row.charged_usd) : "None" }, { label: "Date", cell: (row) => formatDate(row.at, true) }]} />
      <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} /></QueryState></Panel>;
}

function Expenses() {
  const [page, setPage] = useState(1);
  const query = useDomainQuery("get_api_admin_domains_finance_expenses", z.array(expense), { query: { page } });
  return <Panel title="Registrar expenses" description="Everything the registrar charged or added to the account. The list is read every night and with Compare now."><QueryState query={query} empty="No registrar charges read yet.">
    <RowList wide caption="Registrar expenses" rows={query.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Subject", cell: (row) => row.order_id ? orderLink(row.order_id, row.subject) : row.subject || "None" }, { label: "Action", cell: (row) => humanize(row.action.toLowerCase()) }, { label: "Amount", cell: (row) => `${row.amount} ${row.currency}` }, { label: "Date", cell: (row) => formatDate(row.charged_at, true) }, { label: "Account", cell: (row) => humanize(row.account.replace(":", " ")) }]} />
    <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} /></QueryState></Panel>;
}

function Events() {
  const [page, setPage] = useState(1);
  const query = useDomainQuery("get_api_admin_domains_registrars_events", z.array(event), { query: { page } });
  return <Panel title="Connection history" description="Problems, alerts and setting changes. Passwords, codes and customer details are never stored here."><QueryState query={query} empty="No problems recorded.">
    <RowList caption="Connection history" rows={query.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Event", cell: (row) => humanize(row.event) }, { label: "Result", cell: (row) => <Badge value={row.result} /> }, { label: "Detail", cell: (row) => row.detail ?? "None" }, { label: "Account", cell: (row) => humanize(row.account.replace(":", " ")) }, { label: "Time", cell: (row) => formatDate(row.created_at, true) }]} />
    <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} /></QueryState></Panel>;
}
