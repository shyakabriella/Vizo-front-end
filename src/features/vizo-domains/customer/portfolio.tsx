"use client";

import { useState } from "react";
import { z } from "zod";

import { daysUntil, formatDate, humanize } from "../shared/format";
import { actionRow, assetRow, dashboardSchema, eventRow } from "../shared/schemas";
import { actionLabel, reasonText } from "../shared/status";
import { Badge, PageHeader, Pager, Panel, QueryState, Stats, styles, Table, TextLink } from "../shared/ui";
import { useDomainQuery, useNow } from "../shared/use-domain";

const sharedRow = z.object({ asset_id: z.number(), name: z.string(), rights: z.array(z.string()), expires_at: z.string().nullable() });

export function DomainPortfolio() {
  const now = useNow(60_000);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({ page: 1, name: "", view: "" });
  const [actionPage, setActionPage] = useState(1);
  const dashboard = useDomainQuery("get_api_my_domains_dashboard", dashboardSchema);
  const domains = useDomainQuery("get_api_my_domains", z.array(assetRow), { query: { page: filter.page, ...(filter.name ? { name: filter.name } : {}), ...(filter.view === "expiring" ? { expiring: 30 } : filter.view ? { status: filter.view } : {}) } });
  const actions = useDomainQuery("get_api_my_domains_actions", z.array(actionRow), { query: { page: actionPage } });
  const events = useDomainQuery("get_api_my_domains_events", z.array(eventRow));
  const shared = useDomainQuery("get_api_my_domains_shared", z.array(sharedRow));
  const totals = dashboard.data;

  return <div className="space-y-6">
    <PageHeader title="My domains" description="Domains registered through Vizo in your account."><TextLink href="/dashboard/domains">Find a domain</TextLink></PageHeader>
    <QueryState query={dashboard}>{totals && <Stats items={[["Total domains", totals.total], ["Active", totals.active], ["Pending orders", totals.pending], ["Expiring in 30 days", totals.expiring], ["Expired", totals.expired], ["Failed registrations", totals.failed]]} />}</QueryState>

    <Panel title="Domains">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); setFilter((current) => ({ ...current, page: 1, name: text.trim().toLowerCase() })); }}>
        <input aria-label="Search my domains" value={text} maxLength={80} placeholder="Domain name" onChange={(event) => setText(event.target.value)} className={`${styles.input} sm:flex-1`} />
        <select aria-label="Domain status" value={filter.view} className={`${styles.input} sm:w-52`} onChange={(event) => { const view = event.target.value; setFilter((current) => ({ ...current, page: 1, view })); }}>
          <option value="">All domains</option><option value="active">Active</option><option value="expiring">Expiring in 30 days</option><option value="expired">Expired</option><option value="verification_required">Verification required</option><option value="suspended">Suspended</option></select>
        <button type="submit" className={styles.primary}>Search</button>
      </form>
      <QueryState query={domains} empty={filter.name || filter.view ? "No matching domains." : <>You have no domains yet. <TextLink href="/dashboard/domains">Search for one</TextLink></>}>
        <Table caption="My domains" rows={domains.data ?? []} rowKey={(row) => row.id} columns={[
          { label: "Domain", cell: (row) => <TextLink href={`/dashboard/domains/manage/${row.id}`}>{row.name}</TextLink> },
          { label: "Status", cell: (row) => <Badge value={row.lifecycle} /> },
          { label: "Expires", cell: (row) => { const days = daysUntil(row.expires_at, now); return <>{formatDate(row.expires_at)}{days !== null && days >= 0 && days <= 30 && <span className="block text-xs text-amber-800">In {days} days</span>}</>; } },
          { label: "DNS", cell: (row) => <Badge value={row.dns} /> }, { label: "SSL", cell: (row) => <Badge value={row.ssl} /> },
          { label: "Last checked", cell: (row) => row.checked_at ? formatDate(row.checked_at, true) : "Not checked yet" },
        ]} />
        <Pager pagination={domains.pagination} disabled={domains.loading} onPage={(page) => setFilter((current) => ({ ...current, page }))} />
      </QueryState>
    </Panel>

    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Needs your attention"><QueryState query={actions} empty="Nothing needs your attention.">
        <ul className="divide-y divide-slate-100">{actions.data?.map((item) => <li key={item.id} className="space-y-1 py-3 text-sm"><TextLink href={`/dashboard/domains/orders/${item.id}`}>{item.domain}</TextLink>
          <p className="text-slate-600">{item.actions.map(actionLabel).join(". ")}</p>{reasonText(item.reason) && <p className="text-xs text-slate-600">{reasonText(item.reason)}</p>}</li>)}</ul>
        <Pager pagination={actions.pagination} disabled={actions.loading} onPage={setActionPage} /></QueryState></Panel>
      <Panel title="Recent activity" actions={<TextLink href="/dashboard/domains/activity">View all</TextLink>}><QueryState query={events} empty="No activity yet.">
        <ul className="divide-y divide-slate-100">{events.data?.slice(0, 8).map((event) => <li key={event.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{humanize(event.event)}: {humanize(event.result).toLowerCase()}</span><span className="text-xs text-slate-600">{formatDate(event.created_at, true)}</span></li>)}</ul></QueryState></Panel>
    </div>

    {shared.data && shared.data.length > 0 && <Panel title="Shared with me"><ul className="space-y-2">{shared.data.map((item) => <li key={item.asset_id} className="text-sm"><TextLink href={`/dashboard/domains/manage/${item.asset_id}`}>{item.name}</TextLink> <span className="text-slate-600">({item.rights.map((right) => right.replaceAll("_", " ")).join(", ")}, until {formatDate(item.expires_at)})</span></li>)}</ul></Panel>}
  </div>;
}
