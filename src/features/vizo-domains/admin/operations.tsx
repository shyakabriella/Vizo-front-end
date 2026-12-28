"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, humanize } from "../shared/format";
import { eventRow, statusSchema } from "../shared/schemas";
import { Badge, Confirm, Feedback, Field, Notice, Pager, Panel, QueryState, styles, Table, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { orderLink } from "./lists";

const nullable = z.string().nullable();
const request = z.object({ id: z.number(), order_id: z.string(), operation: z.string(), status: z.string(), assignee: z.number().nullable(), resolution: nullable, slot: nullable, created_at: z.string() });
const change = z.object({ id: z.number(), asset_id: z.number(), operation: z.string(), state: z.string(), created_at: z.string() });
const alert = z.object({ id: z.number(), order_id: z.string(), name: z.string(), event: z.string(), result: z.string(), reason: nullable, created_at: z.string() });

function RequestActions({ row, onDone }: { row: z.infer<typeof request>; onDone: () => void }) {
  const [status, setStatus] = useState("reviewing");
  const [evidence, setEvidence] = useState("");
  const [sent, setSent] = useState("");
  const action = useDomainAction();
  const refund = row.operation === "refund";
  const closed = !row.slot;
  if (closed) return <span className="text-slate-600">Closed{row.resolution && `: ${humanize(row.resolution)}`}</span>;
  const after = { onSuccess: onDone, onError: onDone };
  if (row.status === "refunding") return <><Feedback error={action.error} /><Confirm tone="primary" label="Check refund status" confirmLabel="Check status" disabled={action.busy} message="Read the refund result from the payment provider? This does not send another refund." onConfirm={() => void action.run("post_api_admin_domains_refunds_requestId", statusSchema, { path: { requestId: row.id } }, after)} /></>;
  const completable = !["refund", "renew"].includes(row.operation);
  return <div className="space-y-2"><Feedback error={action.error} />
    <div className="flex flex-wrap items-end gap-2"><select aria-label={`New status for request ${row.id}`} className={`${styles.input} w-48`} value={status} onChange={(event) => setStatus(event.target.value)}>{["reviewing", "information_required", "escalated", "declined", ...(completable ? ["completed"] : [])].map((item) => <option key={item} value={item}>{humanize(item)}</option>)}</select>
      {status === "completed" && <input aria-label="Evidence reference" placeholder="Evidence reference" maxLength={100} className={`${styles.input} w-48`} value={evidence} onChange={(event) => setEvidence(event.target.value)} />}
      <Confirm tone="primary" label="Update" confirmLabel="Update request" disabled={action.busy || (status === "completed" && !/^[A-Za-z0-9_-]+$/.test(evidence))} message={`Set this ${row.operation.replaceAll("_", " ")} request to ${humanize(status).toLowerCase()}?`} onConfirm={() => void action.run("patch_api_admin_domains_requests_requestId", statusSchema, { path: { requestId: row.id }, body: { status, ...(status === "completed" ? { evidence } : {}) } }, after)} />
      {refund && row.status === "reviewing" && <input aria-label="Reference of the money sent back" placeholder="Mobile Money refund reference" title="Mulla payments: send the money back first, then enter its reference." maxLength={100} className={`${styles.input} w-60`} value={sent} onChange={(event) => setSent(event.target.value.trim())} />}
      {refund && row.status === "reviewing" && <Confirm label="Approve refund" confirmLabel="Approve refund" phrase="REFUND" disabled={action.busy || (sent !== "" && !/^[A-Za-z0-9._/-]{4,100}$/.test(sent))} message="For a Mulla payment, this only records that you already sent the full amount back. Other providers send the money now. You cannot approve a refund for your own order." onConfirm={() => void action.run("post_api_admin_domains_refunds_requestId", statusSchema, { path: { requestId: row.id }, ...(sent ? { body: { reference: sent } } : {}) }, after)} />}</div></div>;
}

export function Operations() {
  const [pages, setPages] = useState({ requests: 1, changes: 1, alerts: 1, events: 1 });
  const go = (key: keyof typeof pages) => (page: number) => setPages((current) => ({ ...current, [key]: page }));
  const [status, setStatus] = useState("");
  const requests = useDomainQuery("get_api_admin_domains_requests", z.array(request), { query: { page: pages.requests, ...(status ? { status } : {}) } });
  const changes = useDomainQuery("get_api_admin_domains_changes", z.array(change), { query: { page: pages.changes } });
  const alerts = useDomainQuery("get_api_admin_domains_alerts", z.array(alert), { query: { page: pages.alerts } });
  const events = useDomainQuery("get_api_admin_domains_events", z.array(eventRow), { query: { page: pages.events } });
  const action = useDomainAction();
  const review = (id: number, decision: string) => void action.run("post_api_admin_domains_changes_change", z.object({ state: z.string() }), { path: { change: id }, body: { decision } }, { success: "Change updated.", onSuccess: changes.reload, onError: changes.reload });
  return <div className="space-y-6">
    <Panel title="Customer requests" description="Includes refunds, renewals, transfers and support requests."><select aria-label="Filter requests by status" className={`${styles.input} max-w-60`} value={status} onChange={(event) => { setStatus(event.target.value); go("requests")(1); }}><option value="">Any status</option>{["pending", "reviewing", "information_required", "escalated", "refunding", "refund_failed", "refunded", "completed", "declined", "cancelled"].map((item) => <option key={item} value={item}>{humanize(item)}</option>)}</select>
      <QueryState query={requests} empty="No requests."><Table caption="Customer requests" rows={requests.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Request", cell: (row) => `${humanize(row.operation)} ${row.id}` }, { label: "Status", cell: (row) => <Badge value={row.status} /> }, { label: "Assigned", cell: (row) => row.assignee ? `User ${row.assignee}` : "Nobody" }, { label: "Opened", cell: (row) => formatDate(row.created_at, true) }, { label: "Order", cell: (row) => orderLink(row.order_id) }, { label: "Review", cell: (row) => <RequestActions key={`${row.id}-${row.status}`} row={row} onDone={requests.reload} /> }]} /><Pager pagination={requests.pagination} disabled={requests.loading} onPage={go("requests")} /></QueryState></Panel>
    <Panel title="Registrar setting changes" description="Approval sends the change, then reads it back before confirming."><Feedback error={action.error} notice={action.notice} /><QueryState query={changes} empty="No setting changes."><Table caption="Registrar setting changes" rows={changes.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Change", cell: (row) => humanize(row.operation) }, { label: "Status", cell: (row) => <Badge value={row.state} /> }, { label: "Requested", cell: (row) => formatDate(row.created_at, true) }, { label: "Domain", cell: (row) => <TextLink href={`/admin/domains/portfolio/${row.asset_id}`}>Open domain</TextLink> },
      { label: "Review", cell: (row) => row.state === "pending" ? <div className="flex flex-wrap gap-2"><Confirm tone="primary" label="Approve" confirmLabel="Approve change" disabled={action.busy} message="Send this change to the registrar?" onConfirm={() => review(row.id, "approve")} /><Confirm label="Decline" confirmLabel="Decline change" disabled={action.busy} message="Decline this change?" onConfirm={() => review(row.id, "decline")} /></div> : ["submitted", "action_required"].includes(row.state) ? <button type="button" className={styles.secondary} disabled={action.busy} onClick={() => review(row.id, "reconcile")}>Check registrar</button> : "Closed" }]} /><Pager pagination={changes.pagination} disabled={changes.loading} onPage={go("changes")} /></QueryState></Panel>
    <Panel title="Alerts and failed jobs"><QueryState query={alerts} empty="No alerts."><Table caption="Alerts" rows={alerts.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Domain", cell: (row) => orderLink(row.order_id, row.name) }, { label: "Event", cell: (row) => humanize(row.event) }, { label: "Result", cell: (row) => <Badge value={row.result} /> }, { label: "Reason", cell: (row) => humanize(row.reason) }, { label: "Time", cell: (row) => formatDate(row.created_at, true) }]} /><Pager pagination={alerts.pagination} disabled={alerts.loading} onPage={go("alerts")} /></QueryState></Panel>
    <Panel title="Lifecycle events"><QueryState query={events} empty="No events."><Table caption="Lifecycle events" rows={events.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Event", cell: (row) => humanize(row.event) }, { label: "Result", cell: (row) => <Badge value={row.result} /> }, { label: "Time", cell: (row) => formatDate(row.created_at, true) }, { label: "Order", cell: (row) => orderLink(row.order_id) }]} /><Pager pagination={events.pagination} disabled={events.loading} onPage={go("events")} /></QueryState></Panel>
  </div>;
}

const delivery = z.object({ id: z.number(), order_id: z.string(), user_id: z.number(), channel: z.string(), status: z.string(), attempts: z.number(), body: z.string(), created_at: z.string() });
const template = z.object({ id: z.number(), name: z.string(), body: z.string(), created_at: z.string() });

export function Notifications() {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ name: "", body: "" });
  const [audience, setAudience] = useState({ template: "", kind: "expiring", value: "30" });
  const [preview, setPreview] = useState<{ body: Record<string, unknown>; recipients: number; sample: string | null } | null>(null);
  const list = useDomainQuery("get_api_admin_domains_notifications", z.array(delivery), { query: { page } });
  const templates = useDomainQuery("get_api_admin_domains_templates", z.array(template));
  const action = useDomainAction();
  const campaign = useDomainAction();
  const result = z.object({ recipients: z.number(), preview: z.boolean(), sample: nullable });
  const chooseAudience = (value: Partial<typeof audience>) => { setAudience({ ...audience, ...value }); setPreview(null); };
  function check() {
    const body = { template_id: Number(audience.template), key: crypto.randomUUID(), ...(audience.kind === "expiring" ? { expiring: Number(audience.value) } : audience.kind === "action_required" ? { action_required: true } : { lifecycle: "active" }) };
    void campaign.run("post_api_admin_domains_notifications", result, { body: { ...body, preview: true } }, { onSuccess: (data) => setPreview({ body, recipients: data.recipients, sample: data.sample }) });
  }
  return <div className="space-y-6"><Panel title="Delivery history"><Feedback error={action.error} notice={action.notice} /><QueryState query={list} empty="No deliveries."><Table caption="Notification deliveries" rows={list.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Message", cell: (row) => row.body }, { label: "Customer", cell: (row) => `User ${row.user_id}` }, { label: "Channel", cell: (row) => humanize(row.channel) }, { label: "Status", cell: (row) => <Badge value={row.status} /> }, { label: "Attempts", cell: (row) => row.attempts }, { label: "Created", cell: (row) => formatDate(row.created_at, true) },
    { label: "Action", cell: (row) => ["failed", "unavailable"].includes(row.status) && row.attempts < 3 ? <Confirm tone="primary" label="Retry" confirmLabel="Schedule retry" disabled={action.busy} message="Schedule this message again? The previous attempt was reported as not delivered." onConfirm={() => void action.run("post_api_admin_domains_notifications_delivery_retry", statusSchema, { path: { delivery: row.id } }, { success: "Retry scheduled.", onSuccess: list.reload, onError: list.reload })} /> : "None" }]} /><Pager pagination={list.pagination} disabled={list.loading} onPage={setPage} /></QueryState></Panel>
    <Panel title="Send a service message" description="Only customers with domain orders can be selected, and their channel choices are respected."><Feedback error={campaign.error} notice={campaign.notice} />
      <div className="grid gap-4 sm:grid-cols-3"><Field label="Template">{(id) => <select id={id} className={styles.input} value={audience.template} onChange={(event) => chooseAudience({ template: event.target.value })}><option value="">Choose a template</option>{templates.data?.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.id})</option>)}</select>}</Field>
        <Field label="Audience">{(id) => <select id={id} className={styles.input} value={audience.kind} onChange={(event) => chooseAudience({ kind: event.target.value })}><option value="expiring">Domain is expiring</option><option value="action_required">Order needs a decision</option><option value="active">Has an active domain</option></select>}</Field>
        {audience.kind === "expiring" && <Field label="Expiring within days">{(id) => <input id={id} type="number" min={1} max={90} className={styles.input} value={audience.value} onChange={(event) => chooseAudience({ value: event.target.value })} />}</Field>}</div>
      <button type="button" className={styles.secondary} disabled={!audience.template || campaign.busy || (audience.kind === "expiring" && !(Number(audience.value) >= 1 && Number(audience.value) <= 90))} onClick={check}>Preview recipients</button>
      {preview && <div className="space-y-3"><Notice>{preview.recipients} recipients. {preview.sample && <>Example: {preview.sample}</>}</Notice>{preview.recipients > 0 && <Confirm tone="primary" label={`Send to ${preview.recipients} customers`} confirmLabel="Send messages" disabled={campaign.busy} message="Queue this message now? The same preview can only be sent once." onConfirm={() => void campaign.run("post_api_admin_domains_notifications", result, { body: { ...preview.body, preview: false } }, { success: "Messages queued.", onSuccess: () => { setPreview(null); list.reload(); } })} />}</div>}</Panel>
    <Panel title="Templates" description="Use {name}, {status} and {event}. A template named after an event replaces its default message."><div className="grid gap-4 sm:grid-cols-2"><Field label="Name">{(id) => <input id={id} maxLength={61} className={styles.input} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value.toLowerCase() })} />}</Field><Field label="Message">{(id) => <textarea id={id} rows={2} maxLength={1500} className={styles.input} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />}</Field></div>
      <button type="button" className={styles.primary} disabled={action.busy || !/^[a-z][a-z0-9._-]{1,60}$/.test(form.name) || !form.body.trim()} onClick={() => void action.run("post_api_admin_domains_templates", z.object({ id: z.number() }), { body: form }, { success: "Template saved as a new version.", onSuccess: () => { setForm({ name: "", body: "" }); templates.reload(); } })}>Save template</button>
      <QueryState query={templates} empty="No custom templates."><Table caption="Templates" rows={templates.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Name", cell: (row) => row.name }, { label: "Message", cell: (row) => row.body }, { label: "Created", cell: (row) => formatDate(row.created_at, true) }]} /></QueryState></Panel></div>;
}

export function Audit() {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ request_id: "", actor: "", result: "" });
  const [filters, setFilters] = useState(form);
  const list = useDomainQuery("get_api_admin_domains_audit", z.array(z.object({ id: z.number(), actor: z.number().nullable(), operation: z.string(), resource: z.string(), result: z.string(), reason: nullable, request_id: nullable, created_at: z.string() })), { query: { page, ...(filters.request_id ? { request_id: filters.request_id } : {}), ...(filters.actor ? { actor: Number(filters.actor) } : {}), ...(filters.result ? { result: Number(filters.result) } : {}) } });
  return <Panel title="Audit trail" description="Every administrator request, customer change and refused request. Records cannot be edited or deleted."><form className="grid gap-3 md:grid-cols-4" onSubmit={(event) => { event.preventDefault(); setPage(1); setFilters(form); }}>
    <input aria-label="Request identifier" placeholder="Request identifier" maxLength={36} className={`${styles.input} md:col-span-2`} value={form.request_id} onChange={(event) => setForm({ ...form, request_id: event.target.value.trim() })} /><input aria-label="User ID" placeholder="User ID" inputMode="numeric" maxLength={12} className={styles.input} value={form.actor} onChange={(event) => setForm({ ...form, actor: event.target.value.replace(/\D/g, "") })} />
    <div className="flex gap-2"><input aria-label="HTTP result" placeholder="Result, e.g. 403" inputMode="numeric" maxLength={3} className={styles.input} value={form.result} onChange={(event) => setForm({ ...form, result: event.target.value.replace(/\D/g, "") })} /><button type="submit" className={styles.primary}>Filter</button></div></form>
    <QueryState query={list} empty="No matching records."><Table caption="Audit trail" rows={list.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Time", cell: (row) => formatDate(row.created_at, true) }, { label: "User", cell: (row) => row.actor ?? "Not signed in" }, { label: "Operation", cell: (row) => <code className="text-xs">{row.operation}</code> }, { label: "Resource", cell: (row) => <span className="break-all">{row.resource || "None"}</span> }, { label: "Result", cell: (row) => <Badge label={row.result} tone={Number(row.result) < 400 ? "success" : "warning"} /> }, { label: "Reason", cell: (row) => humanize(row.reason) }, { label: "Request", cell: (row) => <span className="break-all text-xs">{row.request_id}</span> }]} /><Pager pagination={list.pagination} disabled={list.loading} onPage={setPage} /></QueryState></Panel>;
}
