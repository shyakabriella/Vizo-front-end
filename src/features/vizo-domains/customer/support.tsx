"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

import { formatDate, humanize } from "../shared/format";
import { orderRow, requestRow, statusSchema } from "../shared/schemas";
import { Badge, Confirm, Feedback, Field, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { SupportThread } from "./support-thread";
import { sectionPath } from "./workspace-nav";

const change = z.object({ id: z.number(), asset_id: z.number(), operation: z.string(), state: z.string(), created_at: z.string(), updated_at: z.string() });

export function DomainSupport() {
  const [pages, setPages] = useState({ orders: 1, requests: 1, changes: 1 });
  const [order, setOrder] = useState("");
  const go = (key: keyof typeof pages) => (page: number) => setPages((current) => ({ ...current, [key]: page }));
  const orders = useDomainQuery("get_api_my_domains_orders", z.array(orderRow), { query: { page: pages.orders } });
  const requests = useDomainQuery("get_api_my_domains_requests", z.array(requestRow), { query: { page: pages.requests } });
  const changes = useDomainQuery("get_api_my_domains_changes", z.array(change), { query: { page: pages.changes } });
  const action = useDomainAction();
  return <div className="space-y-6">
    <PageHeader title="Support" description="Write to Vizo about a domain and follow your requests."><Link href="/contact" className={styles.secondary}>Contact Vizo</Link></PageHeader>
    <Panel title="Write to support"><QueryState query={orders} empty="Messages are linked to an order. You have no orders yet, so use the contact page for general questions.">
      <Field label="Which order is it about?">{(id) => <select id={id} className={`${styles.input} sm:max-w-lg`} value={order} onChange={(event) => setOrder(event.target.value)}><option value="">Choose an order</option>{orders.data?.map((item) => <option key={item.id} value={item.id}>{item.name}, {humanize(item.purpose).toLowerCase()}, {formatDate(item.created_at)}</option>)}</select>}</Field>
      <Pager pagination={orders.pagination} disabled={orders.loading} onPage={(page) => { setOrder(""); go("orders")(page); }} />
    </QueryState></Panel>
    {order && <SupportThread key={order} order={order} />}
    <Panel title="Your requests"><Feedback error={action.error} notice={action.notice} /><QueryState query={requests} empty="No requests."><RowList caption="Requests" rows={requests.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Request", cell: (row) => humanize(row.operation) }, { label: "Status", cell: (row) => <Badge value={row.status} /> }, { label: "Updated", cell: (row) => formatDate(row.updated_at, true) }, { label: "Order", cell: (row) => <TextLink href={`/dashboard/domains/orders/${row.order_id}`}>Open order</TextLink> },
      { label: "Action", cell: (row) => ["pending", "information_required"].includes(row.status) ? <Confirm label="Cancel" confirmLabel="Cancel request" disabled={action.busy} message={`Cancel this ${row.operation.replaceAll("_", " ")} request?`} onConfirm={() => void action.run("delete_api_my_domains_requests_requestId", statusSchema, { path: { requestId: row.id } }, { success: "Request cancelled.", onSuccess: requests.reload, onError: requests.reload })} /> : "None" },
    ]} /><Pager pagination={requests.pagination} disabled={requests.loading} onPage={go("requests")} /></QueryState></Panel>
    <Panel title="Registration setting changes"><QueryState query={changes} empty="No setting changes."><RowList caption="Setting changes" rows={changes.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Change", cell: (row) => humanize(row.operation) }, { label: "Status", cell: (row) => <Badge value={row.state} /> }, { label: "Requested", cell: (row) => formatDate(row.created_at, true) }, { label: "Domain", cell: (row) => <TextLink href={sectionPath(row.asset_id)}>Open domain</TextLink> },
    ]} /><Pager pagination={changes.pagination} disabled={changes.loading} onPage={go("changes")} /></QueryState></Panel>
  </div>;
}
