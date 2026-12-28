"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, formatMoney } from "../shared/format";
import { orderRow, portfolioRow } from "../shared/schemas";
import { orderStage } from "../shared/status";
import { Badge, Notice, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainQuery, useNow } from "../shared/use-domain";
import { Expiry, renewalText } from "./portfolio";
import { filterQuery } from "./portfolio-filters";
import { sectionPath } from "./workspace-nav";

/** Renewal orders of the whole account, or of one domain. */
export function RenewalHistory({ asset }: { asset?: number }) {
  const [page, setPage] = useState(1);
  const orders = useDomainQuery("get_api_my_domains_orders", z.array(orderRow), { query: { purpose: "renewal", page, ...(asset ? { asset } : {}) } });
  return <Panel title="Renewal payments"><QueryState query={orders} empty="No renewals yet.">
    <RowList caption="Renewal payments" rows={orders.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Domain", cell: (row) => <TextLink href={`/dashboard/domains/orders/${row.id}`}>{row.name}</TextLink> }, { label: "Amount", cell: (row) => formatMoney(row.rwf) },
      { label: "Status", cell: (row) => { const stage = orderStage(row); return <Badge label={stage.label} tone={stage.tone} />; } }, { label: "Ordered", cell: (row) => formatDate(row.created_at) },
    ]} /><Pager pagination={orders.pagination} disabled={orders.loading} onPage={setPage} /></QueryState></Panel>;
}

export function DomainRenewals() {
  const now = useNow(60_000);
  const [expiry, setExpiry] = useState("");
  const [page, setPage] = useState(1);
  const domains = useDomainQuery("get_api_my_domains", z.array(portfolioRow), { query: { sort: "expiry", page, ...filterQuery({ status: "", website: "", expiry }) } });
  return <div className="space-y-6">
    <PageHeader title="Renewals" description="Domains that expire first are at the top." />
    <Notice>Vizo never charges you automatically. For each renewal you ask for a price, accept it and pay.</Notice>
    <Panel title="Expiry dates" actions={<select aria-label="Expiry date" value={expiry} className={`${styles.input} sm:w-52`} onChange={(event) => { setExpiry(event.target.value); setPage(1); }}><option value="">All domains</option><option value="30">Within 30 days</option><option value="60">Within 60 days</option><option value="90">Within 90 days</option><option value="expired">Already expired</option></select>}>
      <QueryState query={domains} empty={expiry ? "No domains in this period." : "You have no domains yet."}>
        <RowList caption="Domains by expiry date" rows={domains.data ?? []} rowKey={(row) => row.id} columns={[
          { label: "Domain", cell: (row) => <TextLink href={sectionPath(row.id)}>{row.name}</TextLink> }, { label: "Expires", cell: (row) => <Expiry value={row.expires_at} now={now} /> }, { label: "Auto-renew", cell: (row) => renewalText(row.auto_renew) },
          { label: "Action", cell: (row) => <TextLink href={sectionPath(row.id, "renewal")}>Renewal price<span className="sr-only"> for {row.name}</span></TextLink> },
        ]} /><Pager pagination={domains.pagination} disabled={domains.loading} onPage={setPage} /></QueryState></Panel>
    <RenewalHistory />
  </div>;
}
