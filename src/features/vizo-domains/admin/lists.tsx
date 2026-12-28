"use client";

import { useState } from "react";
import { z } from "zod";

import { BillingTable } from "../customer/billing";
import { formatDate, formatMoney, humanize } from "../shared/format";
import { actionRow, assetRow, dashboardSchema, orderRow } from "../shared/schemas";
import { actionLabel, orderStage, reasonText } from "../shared/status";
import { Badge, Notice, Pager, Panel, QueryState, Stats, styles, Table, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";

const adminDashboard = dashboardSchema.extend({ gross_rwf: z.number(), renewal_rwf: z.number(), held_rwf: z.number(), refunded_rwf: z.number(), outstanding_rwf: z.number(), quoted_cost_rwf: z.number(), estimated_spread: z.number(), open_requests: z.number(), customers: z.number(), independent_customers: z.number(), business_orders: z.number(), standalone_orders: z.number() });
const health = z.object({ last_checked: z.string().nullable(), failures: z.number(), pending_refunds: z.number(), alerts: z.number(), live_registration: z.boolean() });
const alertRow = z.object({ id: z.number(), order_id: z.string(), name: z.string(), event: z.string(), result: z.string(), reason: z.string().nullable(), created_at: z.string() });

export const orderLink = (id: string, label = "Open") => <TextLink href={`/admin/domains/orders/${id}`}>{label}</TextLink>;

export function Overview() {
  const [page, setPage] = useState(1);
  const totals = useDomainQuery("get_api_admin_domains_dashboard", adminDashboard);
  const state = useDomainQuery("get_api_admin_domains_health", health);
  const actions = useDomainQuery("get_api_admin_domains_actions", z.array(actionRow), { query: { page } });
  const alerts = useDomainQuery("get_api_admin_domains_alerts", z.array(alertRow));
  const data = totals.data;
  return <div className="space-y-6">
    <QueryState query={totals}>{data && <>
      <Stats items={[["Total domains", data.total], ["Active", data.active], ["Pending orders", data.pending], ["Failed registrations", data.failed], ["Expiring in 30 days", data.expiring], ["Open requests", data.open_requests]]} />
      <Panel title="Customers and orders" description="Each customer and order is counted once. Independent customers own no Vizo business."><Stats items={[["Customers", data.customers], ["Independent", data.independent_customers], ["With a business", data.customers - data.independent_customers], ["Standalone orders", data.standalone_orders], ["Orders for a business", data.business_orders]]} /></Panel>
      <Panel title="Revenue" description="Amounts come from verified, completed orders."><Stats items={[["Registrations", formatMoney(data.gross_rwf)], ["Renewals", formatMoney(data.renewal_rwf)], ["Outstanding", formatMoney(data.outstanding_rwf)], ["Held", formatMoney(data.held_rwf)], ["Refunded", formatMoney(data.refunded_rwf)], ["Estimated spread", formatMoney(data.estimated_spread)]]} />
        <p className="text-xs text-slate-600">Estimated spread is registration revenue minus the quoted registrar cost ({formatMoney(data.quoted_cost_rwf)}). It is not accounting profit.</p></Panel></>}</QueryState>
    <Panel title="Paid orders to register" description="Paid orders wait here until you register the domain by hand."><div><TextLink href="/admin/domains/orders/pending">Open paid orders</TextLink></div></Panel>
    <Panel title="Service health"><QueryState query={state}>{state.data && <Stats items={[["Last domain check", formatDate(state.data.last_checked, true)], ["Sync failures", state.data.failures], ["Orders to review", state.data.alerts], ["Pending refunds", state.data.pending_refunds], ["Live registration", state.data.live_registration ? "On" : "Off"]]} />}</QueryState></Panel>
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Orders needing action"><QueryState query={actions} empty="No orders need action."><ul className="divide-y divide-slate-100">{actions.data?.map((item) => <li key={item.id} className="py-3 text-sm">{orderLink(item.id, item.domain)}<p className="text-slate-600">{item.actions.map(actionLabel).join(". ")} {reasonText(item.reason)}</p></li>)}</ul><Pager pagination={actions.pagination} disabled={actions.loading} onPage={setPage} /></QueryState></Panel>
      <Panel title="Latest alerts" actions={<TextLink href="/admin/domains/operations">View all</TextLink>}><QueryState query={alerts} empty="No alerts."><ul className="divide-y divide-slate-100">{alerts.data?.slice(0, 10).map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{orderLink(item.order_id, item.name)}: {humanize(item.event).toLowerCase()} <Badge value={item.result} /></span><span className="text-xs text-slate-600">{formatDate(item.created_at, true)}</span></li>)}</ul></QueryState></Panel>
    </div>
  </div>;
}

type Filters = { name: string; status: string; customer: string };

function FilterBar({ statuses, onApply }: { statuses: string[]; onApply: (filters: Filters) => void }) {
  const [form, setForm] = useState<Filters>({ name: "", status: "", customer: "" });
  return <form className="flex flex-col gap-3 md:flex-row" onSubmit={(event) => { event.preventDefault(); onApply({ ...form, name: form.name.trim().toLowerCase() }); }}>
    <input aria-label="Domain name" placeholder="Domain name" maxLength={80} value={form.name} className={`${styles.input} md:flex-1`} onChange={(event) => setForm({ ...form, name: event.target.value })} />
    <input aria-label="Customer ID" placeholder="Customer ID" inputMode="numeric" maxLength={12} value={form.customer} className={`${styles.input} md:w-36`} onChange={(event) => setForm({ ...form, customer: event.target.value.replace(/\D/g, "") })} />
    <select aria-label="Status" value={form.status} className={`${styles.input} md:w-52`} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="">Any status</option>{statuses.map((item) => <option key={item} value={item}>{humanize(item)}</option>)}</select>
    <button type="submit" className={styles.primary}>Apply</button>
  </form>;
}

const query = ({ name, status, customer }: Filters, page: number) => ({ page, ...(name ? { name } : {}), ...(status ? { status } : {}), ...(customer ? { user_id: Number(customer) } : {}) });
const none: Filters = { name: "", status: "", customer: "" };
const customerLink = (id: number) => <TextLink href={`/admin/domains/customers/${id}`}>Customer {id}</TextLink>;

export function Portfolio() {
  const [filters, setFilters] = useState(none);
  const [page, setPage] = useState(1);
  const list = useDomainQuery("get_api_admin_domains", z.array(assetRow), { query: query(filters, page) });
  return <Panel title="All domains"><FilterBar statuses={["active", "expired", "verification_required", "suspended", "redemption_period", "pending_delete"]} onApply={(value) => { setFilters(value); setPage(1); }} />
    <QueryState query={list} empty="No matching domains."><Table caption="All domains" rows={list.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Domain", cell: (row) => <TextLink href={`/admin/domains/portfolio/${row.id}`}>{row.name}</TextLink> }, { label: "Owner", cell: (row) => customerLink(row.user_id) }, { label: "Status", cell: (row) => <Badge value={row.lifecycle} /> }, { label: "Expires", cell: (row) => formatDate(row.expires_at) },
      { label: "DNS", cell: (row) => <Badge value={row.dns} /> }, { label: "SSL", cell: (row) => <Badge value={row.ssl} /> }, { label: "Sync", cell: (row) => row.sync_error ? <Badge label={humanize(row.sync_error)} tone="warning" /> : formatDate(row.checked_at, true) },
    ]} /><Pager pagination={list.pagination} disabled={list.loading} onPage={setPage} /></QueryState></Panel>;
}

export function Orders() {
  const [filters, setFilters] = useState(none);
  const [page, setPage] = useState(1);
  const list = useDomainQuery("get_api_admin_domains_orders", z.array(orderRow), { query: query(filters, page) });
  return <div className="space-y-6"><Panel title="Paid orders to register" description="Paid orders wait here until you register the domain by hand."><div><TextLink href="/admin/domains/orders/pending">Open paid orders</TextLink></div></Panel><Panel title="Orders"><FilterBar statuses={["pending", "awaiting_payment", "processing", "action_required", "manual_review", "completed", "failed", "expired", "refunded"]} onApply={(value) => { setFilters(value); setPage(1); }} />
    <QueryState query={list} empty="No matching orders."><Table caption="Domain orders" rows={list.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Domain", cell: (row) => orderLink(row.id, row.name) }, { label: "Customer", cell: (row) => customerLink(row.user_id) }, { label: "Type", cell: (row) => humanize(row.purpose) }, { label: "Website", cell: (row) => row.connection === "none" ? "Standalone" : humanize(row.connection) }, { label: "Stage", cell: (row) => { const stage = orderStage(row); return <Badge label={stage.label} tone={stage.tone} />; } },
      { label: "Payment", cell: (row) => <Badge value={row.payment} /> }, { label: "Amount", cell: (row) => formatMoney(row.rwf) }, { label: "Created", cell: (row) => formatDate(row.created_at, true) },
    ]} /><Pager pagination={list.pagination} disabled={list.loading} onPage={setPage} /></QueryState></Panel><BillingTable admin /></div>;
}

export function Customers() {
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const list = useDomainQuery("get_api_admin_domains_customers", z.array(z.object({ id: z.number(), name: z.string(), email: z.string(), orders: z.number(), businesses: z.number() })), { query: { page, ...(email ? { email } : {}), ...(type ? { type } : {}) } });
  return <Panel title="Domain customers"><form className="flex flex-col gap-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); setEmail(text.trim()); setPage(1); }}><input aria-label="Exact email address" type="email" placeholder="Exact email address" maxLength={254} value={text} className={`${styles.input} sm:flex-1`} onChange={(event) => setText(event.target.value)} /><select aria-label="Customer type" className={`${styles.input} sm:w-56`} value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="">All customers</option><option value="independent">Independent</option><option value="business">With a business</option></select><button type="submit" className={styles.primary}>Find</button></form>
    <QueryState query={list} empty="No matching customers."><Table caption="Domain customers" rows={list.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Name", cell: (row) => <TextLink href={`/admin/domains/customers/${row.id}`}>{row.name}</TextLink> }, { label: "Email", cell: (row) => row.email }, { label: "Type", cell: (row) => <Badge label={row.businesses ? `Business owner (${row.businesses})` : "Independent"} tone="neutral" /> }, { label: "Orders", cell: (row) => row.orders }]} /><Pager pagination={list.pagination} disabled={list.loading} onPage={setPage} /></QueryState></Panel>;
}

export function Customer({ id }: { id: number }) {
  const customer = useDomainQuery("get_api_admin_domains_customers_customer", z.object({ user: z.object({ id: z.number(), name: z.string(), email: z.string(), is_active: z.number() }), domains: z.number(), orders: z.number(), businesses: z.array(z.object({ public_id: z.string(), name: z.string() })) }), { path: { customer: id } });
  const assets = useDomainQuery("get_api_admin_domains", z.array(assetRow), { query: { user_id: id } });
  const orders = useDomainQuery("get_api_admin_domains_orders", z.array(orderRow), { query: { user_id: id } });
  if (customer.status === 404) return <Notice tone="warning">This user has no domain orders.</Notice>;
  return <div className="space-y-6"><Panel title={customer.data?.user.name ?? "Customer"} description={customer.data?.user.email}><QueryState query={customer}>{customer.data && <><Stats items={[["Domains", customer.data.domains], ["Orders", customer.data.orders], ["Account", customer.data.user.is_active ? "Active" : "Inactive"]]} /><p className="text-sm">Businesses: {customer.data.businesses.map((item) => item.name).join(", ") || "none"}</p></>}</QueryState></Panel>
    <Panel title="Domains"><QueryState query={assets} empty="No domains."><Table caption="Customer domains" rows={assets.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Domain", cell: (row) => <TextLink href={`/admin/domains/portfolio/${row.id}`}>{row.name}</TextLink> }, { label: "Status", cell: (row) => <Badge value={row.lifecycle} /> }, { label: "Expires", cell: (row) => formatDate(row.expires_at) }]} /></QueryState></Panel>
    <Panel title="Orders"><QueryState query={orders} empty="No orders."><Table caption="Customer orders" rows={orders.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Domain", cell: (row) => orderLink(row.id, row.name) }, { label: "Stage", cell: (row) => <Badge label={orderStage(row).label} tone={orderStage(row).tone} /> }, { label: "Amount", cell: (row) => formatMoney(row.rwf) }]} /></QueryState></Panel></div>;
}
