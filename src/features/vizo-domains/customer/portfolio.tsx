"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

import { daysUntil, formatDate } from "../shared/format";
import { dashboardSearch } from "../shared/purchase";
import { portfolioRow } from "../shared/schemas";
import { connectionState } from "../shared/status";
import { Badge, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainQuery, useNow } from "../shared/use-domain";
import { emptyFilters, filterQuery, type PortfolioFilters } from "./portfolio-filters";
import { sectionPath } from "./workspace-nav";

const sharedRow = z.object({ asset_id: z.number(), name: z.string(), rights: z.array(z.string()), expires_at: z.string().nullable() });
type Row = z.infer<typeof portfolioRow>;

export function Expiry({ value, now }: { value: string | null; now: number }) {
  const days = daysUntil(value, now);
  return <>{formatDate(value)}{days !== null && days <= 30 && <span className="block text-xs font-medium text-amber-800">{days < 0 ? "Expired" : `In ${days} days`}</span>}</>;
}

export const renewalText = (value: boolean | null) => value === null ? "Not reported" : value ? "On" : "Off";

function RowActions({ row }: { row: Row }) {
  return <span className="flex justify-end gap-x-4 xl:justify-start">{([["DNS", "dns"], ["Renew", "renewal"]] as const).map(([label, key]) =>
    <Link key={key} href={sectionPath(row.id, key)} aria-label={`${label}: ${row.name}`} className="font-semibold text-indigo-700 underline-offset-2 hover:underline">{label}</Link>)}</span>;
}

export function DomainPortfolio({ initial = emptyFilters }: { initial?: PortfolioFilters }) {
  const now = useNow(60_000);
  const [text, setText] = useState("");
  const [filters, setFilters] = useState(initial);
  const [name, setName] = useState("");
  const [page, setPage] = useState(1);
  const domains = useDomainQuery("get_api_my_domains", z.array(portfolioRow), { query: { page, ...(name ? { name } : {}), ...filterQuery(filters) } });
  const shared = useDomainQuery("get_api_my_domains_shared", z.array(sharedRow));
  const filtered = Boolean(name) || Object.values(filters).some(Boolean);
  const change = (values: Partial<PortfolioFilters>) => { setPage(1); setFilters((current) => ({ ...current, ...values })); };

  return <div className="space-y-6">
    <PageHeader title="My domains" description="Domains registered through Vizo in your account. Open one to manage it."><Link href={dashboardSearch} className={styles.primary}>Register a domain</Link></PageHeader>
    <Panel>
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(3,11rem)_auto]" onSubmit={(event) => { event.preventDefault(); setPage(1); setName(text.trim().toLowerCase()); }}>
        <input aria-label="Search my domains" value={text} maxLength={80} placeholder="Domain name" onChange={(event) => setText(event.target.value)} className={styles.input} />
        <select aria-label="Domain status" value={filters.status} className={styles.input} onChange={(event) => change({ status: event.target.value })}>
          <option value="">Any status</option><option value="active">Active</option><option value="expired">Expired</option><option value="verification_required">Verification required</option><option value="suspended">Suspended</option></select>
        <select aria-label="Expiry date" value={filters.expiry} className={styles.input} onChange={(event) => change({ expiry: event.target.value })}>
          <option value="">Any expiry date</option><option value="30">Within 30 days</option><option value="60">Within 60 days</option><option value="90">Within 90 days</option><option value="expired">Already expired</option></select>
        <select aria-label="Website" value={filters.website} className={styles.input} onChange={(event) => change({ website: event.target.value })}>
          <option value="">Any website</option><option value="connected">Connected</option><option value="pending">Connecting</option><option value="none">No website</option></select>
        <button type="submit" className={styles.secondary}>Search</button>
      </form>
      <QueryState query={domains} empty={filtered ? <>No domain matches these filters. <button type="button" className="font-semibold text-indigo-700 underline" onClick={() => { setText(""); setName(""); setPage(1); setFilters(emptyFilters); }}>Clear filters</button></>
        : <>You have no domains yet. <TextLink href={dashboardSearch}>Find your first domain</TextLink></>}>
        <RowList wide caption="My domains" rows={domains.data ?? []} rowKey={(row) => row.id} columns={[
          { label: "Domain", cell: (row) => <><TextLink href={sectionPath(row.id)}>{row.name}</TextLink><span className="block text-xs text-slate-600">Registered {formatDate(row.registered_at)}</span></> },
          { label: "Status", cell: (row) => <Badge value={row.lifecycle} /> },
          { label: "Expires", cell: (row) => <Expiry value={row.expires_at} now={now} /> },
          { label: "Auto-renew", cell: (row) => renewalText(row.auto_renew) },
          { label: "DNS", cell: (row) => <Badge value={row.dns} /> },
          { label: "Website", cell: (row) => row.website ? <>{row.website}{row.connection !== "connected" && <span className="block text-xs text-slate-600">{connectionState(row.connection).label}</span>}</> : "None" },
          { label: "Actions", cell: (row) => <RowActions row={row} /> },
        ]} />
        <Pager pagination={domains.pagination} disabled={domains.loading} onPage={setPage} />
      </QueryState>
    </Panel>
    {shared.data && shared.data.length > 0 && <Panel title="Shared with me" description="Domains owned by someone else who gave you limited access."><ul className="space-y-2">{shared.data.map((item) => <li key={item.asset_id} className="text-sm"><TextLink href={sectionPath(item.asset_id)}>{item.name}</TextLink> <span className="text-slate-600">({item.rights.map((right) => right.replaceAll("_", " ")).join(", ")}, until {formatDate(item.expires_at)})</span></li>)}</ul></Panel>}
  </div>;
}
