"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate } from "../shared/format";
import { customerEventRow } from "../shared/schemas";
import { eventText } from "../shared/status";
import { Badge, PageHeader, Pager, Panel, QueryState, RowList, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";

/** History of the whole account, or of one domain with its renewals. */
export function EventHistory({ asset, limit }: { asset?: number; limit?: number }) {
  const [page, setPage] = useState(1);
  const events = useDomainQuery("get_api_my_domains_events", z.array(customerEventRow), { query: { page, ...(asset ? { asset } : {}) } });
  return <QueryState query={events} empty="No activity yet."><RowList caption="Domain activity" rows={(events.data ?? []).slice(0, limit)} rowKey={(row) => row.id} columns={[
    { label: "Event", cell: (row) => <span className="text-sm font-medium">{eventText(row.event)}</span> }, ...(asset ? [] : [{ label: "Domain", cell: (row: z.infer<typeof customerEventRow>) => <span className="break-all">{row.name}</span> }]),
    { label: "Result", cell: (row) => <Badge value={row.result} /> }, { label: "Time", cell: (row) => formatDate(row.created_at, true) }, { label: "Order", cell: (row) => <TextLink href={`/dashboard/domains/orders/${row.order_id}`}>Open order</TextLink> },
  ]} />{!limit && <Pager pagination={events.pagination} disabled={events.loading} onPage={setPage} />}</QueryState>;
}

export function DomainActivity() {
  return <div className="space-y-6"><PageHeader title="Activity" description="Everything that happened to your domains and orders, newest first." /><Panel><EventHistory /></Panel></div>;
}
