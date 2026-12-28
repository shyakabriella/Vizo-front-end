"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { useAuth } from "@/hooks/use-auth";
import { daysUntil, formatDate, formatMoney, humanize } from "../shared/format";
import { createBusinessPath, dashboardSearch } from "../shared/purchase";
import { actionRow, capabilitySchema, orderRow, overviewSchema, portfolioRow } from "../shared/schemas";
import { actionLabel, messageText, orderStage, reasonText } from "../shared/status";
import { Badge, Notice, PageHeader, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainQuery, useNow } from "../shared/use-domain";
import { noteRow } from "./notifications";
import { normalizeSearch, searchLimit } from "./search";
import { sectionPath, workspaceBase } from "./workspace-nav";

function QuickSearch() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  return <form role="search" className="space-y-2" onSubmit={(event) => {
    event.preventDefault();
    const name = normalizeSearch(text);
    if (name) router.push(`${dashboardSearch}?name=${encodeURIComponent(name)}`);
    else setError("Enter a name such as yourname or yourname.com, without https:// or www.");
  }}>
    <label htmlFor="overview-search" className="block text-sm font-medium text-slate-800">Find a new domain</label>
    <div className="flex flex-col gap-3 sm:flex-row"><input id="overview-search" value={text} maxLength={searchLimit} placeholder="yourname.com" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby={error ? "overview-search-error" : undefined} aria-invalid={Boolean(error)}
      onChange={(event) => { setText(event.target.value); setError(""); }} className={`${styles.input} flex-1`} /><button type="submit" className={styles.primary}>Search</button></div>
    {error && <p id="overview-search-error" role="alert" className="text-sm text-red-700">{error}</p>}
  </form>;
}

export function DomainOverviewPage() {
  const { user } = useAuth();
  const { businesses, hasLoaded, error } = useBusinessWorkspace();
  const now = useNow(60_000);
  const totals = useDomainQuery("get_api_my_domains_dashboard", overviewSchema);
  const domains = useDomainQuery("get_api_my_domains", z.array(portfolioRow));
  const orders = useDomainQuery("get_api_my_domains_orders", z.array(orderRow));
  const actions = useDomainQuery("get_api_my_domains_actions", z.array(actionRow));
  const notes = useDomainQuery("get_api_my_domains_notifications", z.array(noteRow));
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const data = totals.data;
  const portfolio = `${workspaceBase}/portfolio`;
  const stats: [string, number, string][] = data ? [
    ["Total domains", data.total, portfolio], ["Active", data.active, `${portfolio}?status=active`],
    ["Pending registrations", data.pending_registrations, `${workspaceBase}/orders`], ["Pending payments", data.pending_payments, `${workspaceBase}/orders`],
    ["Expiring in 30 days", data.expiring, `${portfolio}?expiry=30`], ["Expired", data.expired, `${portfolio}?expiry=expired`],
    ["Connected websites", data.connected, `${workspaceBase}/connections?website=connected`], ["Connections in progress", data.connecting, `${workspaceBase}/connections?website=pending`],
  ] : [];

  return <div className="space-y-6">
    <PageHeader title="Your domains" description="Buy, renew and manage your domains here. You do not need a business on Vizo.">
      <Link href={dashboardSearch} className={styles.primary}>Register a domain</Link>
      <Link href={`${workspaceBase}/transfers`} className={styles.secondary}>Transfer a domain</Link>
    </PageHeader>

    {capabilities.data && !capabilities.data.checkout && <Notice tone="warning">Online payment for domains is not open yet. You can keep names in your cart, and nothing is charged. <TextLink href={dashboardSearch}>Open your cart</TextLink></Notice>}
    {capabilities.data?.lookup_enabled && <QuickSearch />}
    {user?.roles.includes("business_owner") && hasLoaded && !error && businesses.length === 0 && <Notice>Do you also want a business page on Vizo? <TextLink href={createBusinessPath}>Add your business</TextLink></Notice>}

    <QueryState query={totals}>{data && <dl aria-label="Domain totals" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 md:grid-cols-4">
      {stats.map(([label, value, href]) => <div key={label} className="relative bg-white p-4 focus-within:bg-indigo-50 hover:bg-slate-50">
        <dt className="text-sm text-slate-600"><Link href={href} className="after:absolute after:inset-0">{label}</Link></dt><dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</dd></div>)}
    </dl>}</QueryState>

    <Panel title="Needs your attention"><QueryState query={actions} empty="Nothing needs your attention.">
      <ul className="divide-y divide-slate-100">{actions.data?.slice(0, 5).map((item) => <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
        <div className="min-w-0"><p className="break-all font-semibold text-slate-900">{item.domain}</p><p className="text-slate-600">{item.actions.map(actionLabel).join(". ")}</p>{reasonText(item.reason) && <p className="text-slate-600">{reasonText(item.reason)}</p>}</div>
        <TextLink href={`${workspaceBase}/orders/${item.id}`}>Review</TextLink></li>)}</ul>
      {(actions.pagination?.total ?? 0) > 5 && <TextLink href={`${workspaceBase}/orders`}>See all orders</TextLink>}</QueryState></Panel>

    <Panel title="Recently added domains" actions={<TextLink href={portfolio}>All domains</TextLink>}>
      <QueryState query={domains} empty={<>You have no domains yet. <TextLink href={dashboardSearch}>Find your first domain</TextLink></>}>
        <RowList caption="Recently added domains" rows={(domains.data ?? []).slice(0, 5)} rowKey={(row) => row.id} columns={[
          { label: "Domain", cell: (row) => <TextLink href={sectionPath(row.id)}>{row.name}</TextLink> },
          { label: "Status", cell: (row) => <Badge value={row.lifecycle} /> },
          { label: "Expires", cell: (row) => { const days = daysUntil(row.expires_at, now); return `${formatDate(row.expires_at)}${days !== null && days >= 0 && days <= 30 ? `, in ${days} days` : ""}`; } },
          { label: "Website", cell: (row) => row.website ?? "None" },
        ]} /></QueryState></Panel>

    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Recent orders" actions={<TextLink href={`${workspaceBase}/orders`}>All orders</TextLink>}><QueryState query={orders} empty="No orders yet.">
        <ul className="divide-y divide-slate-100">{orders.data?.slice(0, 5).map((order) => { const stage = orderStage(order); return <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <div className="min-w-0"><TextLink href={`${workspaceBase}/orders/${order.id}`}><span className="break-all">{order.name}</span></TextLink><p className="text-slate-600">{humanize(order.purpose)}, {formatMoney(order.rwf)}</p></div><Badge label={stage.label} tone={stage.tone} /></li>; })}</ul></QueryState></Panel>
      <Panel title="Notifications" actions={<TextLink href={`${workspaceBase}/notifications`}>All notifications</TextLink>}><QueryState query={notes} empty="No notifications yet.">
        <ul className="divide-y divide-slate-100">{notes.data?.slice(0, 5).map((item) => <li key={item.id} className="py-3 text-sm"><p className={`break-words ${item.channel === "database" && !item.read_at ? "font-semibold" : ""}`}>{messageText(item.body)}</p><p className="text-slate-600">{formatDate(item.created_at, true)}</p></li>)}</ul></QueryState></Panel>
    </div>
  </div>;
}
