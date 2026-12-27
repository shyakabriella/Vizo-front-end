"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, humanize } from "../shared/format";
import { capabilitySchema, eventRow, requestRow, statusSchema } from "../shared/schemas";
import { Badge, Confirm, Feedback, PageHeader, Pager, Panel, QueryState, styles, Table, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

const note = z.object({ id: z.number(), order_id: z.string(), channel: z.string(), body: z.string(), status: z.string(), created_at: z.string(), read_at: z.string().nullable() });
const change = z.object({ id: z.number(), asset_id: z.number(), operation: z.string(), state: z.string(), created_at: z.string(), updated_at: z.string() });
const channelSchema = z.object({ channels: z.array(z.string()) });
const channelNames: Record<string, string> = { database: "Vizo inbox", mail: "Email", sms: "SMS", whatsapp: "WhatsApp" };
const order = (id: string) => <TextLink href={`/dashboard/domains/orders/${id}`}>Open order</TextLink>;

function Preferences() {
  const preferences = useDomainQuery("get_api_my_domains_preferences", channelSchema);
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const action = useDomainAction();
  const [draft, setDraft] = useState<string[] | null>(null);
  const selected = draft ?? preferences.data?.channels ?? [];
  return <Panel title="Notification preferences"><QueryState query={preferences}><QueryState query={capabilities}>
    <fieldset className="space-y-2"><legend className="sr-only">Channels</legend>{Object.entries(channelNames).map(([value, label]) => {
      const offered = capabilities.data?.channels[value] !== "disabled";
      return <label key={value} className="flex items-center gap-3 text-sm"><input type="checkbox" checked={selected.includes(value)} disabled={action.busy || (!offered && !selected.includes(value))} onChange={(event) => setDraft(event.target.checked ? [...selected, value] : selected.filter((item) => item !== value))} />{label}{!offered && <span className="text-slate-600">(not available yet)</span>}</label>;
    })}</fieldset>
    <Feedback error={action.error} notice={action.notice} />
    <button type="button" className={styles.secondary} disabled={!draft || action.busy} onClick={() => void action.run("put_api_my_domains_preferences", channelSchema, { body: { channels: selected } }, { success: "Preferences saved.", onSuccess: () => { setDraft(null); preferences.reload(); } })}>Save preferences</button>
  </QueryState></QueryState></Panel>;
}

export function DomainActivity() {
  const [pages, setPages] = useState({ notes: 1, requests: 1, changes: 1, events: 1 });
  const go = (key: keyof typeof pages) => (page: number) => setPages((current) => ({ ...current, [key]: page }));
  const notes = useDomainQuery("get_api_my_domains_notifications", z.array(note), { query: { page: pages.notes } });
  const requests = useDomainQuery("get_api_my_domains_requests", z.array(requestRow), { query: { page: pages.requests } });
  const changes = useDomainQuery("get_api_my_domains_changes", z.array(change), { query: { page: pages.changes } });
  const events = useDomainQuery("get_api_my_domains_events", z.array(eventRow), { query: { page: pages.events } });
  const action = useDomainAction();
  return <div className="space-y-6">
    <PageHeader title="Activity and support" description="Notifications, requests and history. To write to support, open the related order." />
    <Feedback error={action.error} notice={action.notice} />
    <Panel title="Notifications"><QueryState query={notes} empty="No notifications yet."><ul className="divide-y divide-slate-100">{notes.data?.map((item) => <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
      <div className="min-w-0"><p className={`break-words ${item.channel === "database" && !item.read_at ? "font-semibold" : ""}`}>{item.body}</p><p className="mt-1 text-xs text-slate-600">{channelNames[item.channel] ?? item.channel}, {formatDate(item.created_at, true)}</p></div>
      <div className="flex gap-3">{order(item.order_id)}{item.status === "stored" && !item.read_at && <button type="button" className="font-semibold underline" disabled={action.busy} onClick={() => void action.run("patch_api_my_domains_notifications_delivery_read", z.object({ read: z.boolean() }), { path: { delivery: item.id } }, { onSuccess: notes.reload })}>Mark as read</button>}</div></li>)}</ul>
      <Pager pagination={notes.pagination} disabled={notes.loading} onPage={go("notes")} /></QueryState></Panel>
    <Panel title="Requests to Vizo"><QueryState query={requests} empty="No requests."><Table caption="Requests" rows={requests.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Request", cell: (row) => humanize(row.operation) }, { label: "Status", cell: (row) => <Badge value={row.status} /> }, { label: "Updated", cell: (row) => formatDate(row.updated_at, true) }, { label: "Order", cell: (row) => order(row.order_id) },
      { label: "Action", cell: (row) => ["pending", "information_required"].includes(row.status) ? <Confirm label="Cancel" disabled={action.busy} message={`Cancel this ${row.operation.replaceAll("_", " ")} request?`} onConfirm={() => void action.run("delete_api_my_domains_requests_requestId", statusSchema, { path: { requestId: row.id } }, { success: "Request cancelled.", onSuccess: requests.reload, onError: requests.reload })} /> : "None" },
    ]} /><Pager pagination={requests.pagination} disabled={requests.loading} onPage={go("requests")} /></QueryState></Panel>
    <Panel title="Domain setting changes"><QueryState query={changes} empty="No setting changes."><Table caption="Setting changes" rows={changes.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Change", cell: (row) => humanize(row.operation) }, { label: "Status", cell: (row) => <Badge value={row.state} /> }, { label: "Requested", cell: (row) => formatDate(row.created_at, true) }, { label: "Domain", cell: (row) => <TextLink href={`/dashboard/domains/manage/${row.asset_id}`}>Open domain</TextLink> },
    ]} /><Pager pagination={changes.pagination} disabled={changes.loading} onPage={go("changes")} /></QueryState></Panel>
    <Preferences />
    <Panel title="History"><QueryState query={events} empty="No history yet."><Table caption="Domain history" rows={events.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Event", cell: (row) => humanize(row.event) }, { label: "Result", cell: (row) => <Badge value={row.result} /> }, { label: "Time", cell: (row) => formatDate(row.created_at, true) }, { label: "Order", cell: (row) => order(row.order_id) },
    ]} /><Pager pagination={events.pagination} disabled={events.loading} onPage={go("events")} /></QueryState></Panel>
  </div>;
}
