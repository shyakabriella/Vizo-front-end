"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, formatMoney, humanize } from "../shared/format";
import { orderRow } from "../shared/schemas";
import { connectionState, orderStage } from "../shared/status";
import { Badge, PageHeader, Pager, QueryState, styles, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { normalizeSearch } from "./search";

const rows = z.array(orderRow);
const filters = [["", "All orders"], ["pending", "Not paid"], ["awaiting_payment", "Payment pending"], ["processing", "Processing"], ["action_required", "Decision needed"], ["manual_review", "Under review"], ["completed", "Completed"], ["failed", "Payment failed"], ["expired", "Expired"], ["refunded", "Refunded"]];

export function DomainOrders() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState({ page: 1, name: "", status: "" });
  const orders = useDomainQuery("get_api_my_domains_orders", rows, { query: { page: query.page, ...(query.name ? { name: query.name } : {}), ...(query.status ? { status: query.status } : {}) } });

  return <div className="space-y-6">
    <PageHeader title="Domain orders" description="Registrations and renewals, with their verified payment and registrar status." />
    <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); setQuery((current) => ({ ...current, page: 1, name: normalizeSearch(text) ?? text.trim().toLowerCase().slice(0, 80) })); }}>
      <input aria-label="Search orders by domain" value={text} maxLength={80} placeholder="Domain name" onChange={(event) => setText(event.target.value)} className={`${styles.input} sm:flex-1`} />
      <select aria-label="Order status" value={query.status} className={`${styles.input} sm:w-52`} onChange={(event) => { const status = event.target.value; setQuery((current) => ({ ...current, page: 1, status })); }}>
        {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      <button type="submit" className={styles.primary}>Search</button>
      <button type="button" className={styles.secondary} disabled={orders.loading} onClick={orders.reload}>Refresh</button>
    </form>
    <QueryState query={orders} empty="No matching orders.">
      <ul className="space-y-3">{orders.data?.map((order) => {
        const stage = orderStage(order);
        return <li key={order.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="break-all font-semibold">{order.name}</h2><p className="mt-1 text-xs text-slate-600">{humanize(order.purpose)}, {formatDate(order.created_at, true)}</p></div>
            <Badge label={stage.label} tone={stage.tone} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><span>{formatMoney(order.rwf)}{order.connection !== "none" && `, website: ${connectionState(order.connection).label.toLowerCase()}`}</span>
            <TextLink href={`/dashboard/domains/orders/${order.id}`}>View order</TextLink></div>
        </li>;
      })}</ul>
      <Pager pagination={orders.pagination} disabled={orders.loading} onPage={(page) => setQuery((current) => ({ ...current, page }))} />
    </QueryState>
  </div>;
}
