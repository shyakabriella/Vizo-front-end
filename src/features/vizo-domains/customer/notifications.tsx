"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate } from "../shared/format";
import { capabilitySchema } from "../shared/schemas";
import { messageText } from "../shared/status";
import { Feedback, Notice, PageHeader, Pager, Panel, QueryState, styles, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

export const noteRow = z.object({ id: z.number(), order_id: z.string(), channel: z.string(), body: z.string(), status: z.string(), created_at: z.string(), read_at: z.string().nullable() });
const channelSchema = z.object({ channels: z.array(z.string()) });
const channelNames: Record<string, string> = { database: "Vizo inbox", mail: "Email", sms: "SMS", whatsapp: "WhatsApp" };

function Preferences() {
  const preferences = useDomainQuery("get_api_my_domains_preferences", channelSchema);
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const action = useDomainAction();
  const [draft, setDraft] = useState<string[] | null>(null);
  const selected = draft ?? preferences.data?.channels ?? [];
  return <Panel title="How we contact you" description="You receive messages about payments, registrations, renewals, expiry dates, DNS, security changes and requests."><QueryState query={preferences}><QueryState query={capabilities}>
    {capabilities.data && !capabilities.data.notifications && <Notice tone="warning">Domain notifications are not switched on yet. Check your orders and domains here for the current status.</Notice>}
    <fieldset className="space-y-2"><legend className="sr-only">Channels</legend>{Object.entries(channelNames).map(([value, label]) => {
      const offered = capabilities.data?.channels[value] !== "disabled";
      return <label key={value} className="flex min-h-9 items-center gap-3 text-sm"><input type="checkbox" checked={selected.includes(value)} disabled={action.busy || (!offered && !selected.includes(value))} onChange={(event) => setDraft(event.target.checked ? [...selected, value] : selected.filter((item) => item !== value))} />{label}{!offered && <span className="text-slate-600">(not available yet)</span>}</label>;
    })}</fieldset>
    <Feedback error={action.error} notice={action.notice} />
    <button type="button" className={styles.secondary} disabled={!draft || action.busy} onClick={() => void action.run("put_api_my_domains_preferences", channelSchema, { body: { channels: selected } }, { success: "Preferences saved.", onSuccess: () => { setDraft(null); preferences.reload(); } })}>Save preferences</button>
  </QueryState></QueryState></Panel>;
}

export function DomainNotifications() {
  const [page, setPage] = useState(1);
  const notes = useDomainQuery("get_api_my_domains_notifications", z.array(noteRow), { query: { page } });
  const action = useDomainAction();
  return <div className="space-y-6">
    <PageHeader title="Notifications" description="Messages about your domains." />
    <Feedback error={action.error} notice={action.notice} />
    <Panel title="Messages"><QueryState query={notes} empty="No notifications yet."><ul className="divide-y divide-slate-100">{notes.data?.map((item) => <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
      <div className="min-w-0"><p className={`break-words ${item.channel === "database" && !item.read_at ? "font-semibold" : ""}`}>{messageText(item.body)}</p><p className="mt-1 text-slate-600">{channelNames[item.channel] ?? item.channel}, {formatDate(item.created_at, true)}</p></div>
      <div className="flex gap-3"><TextLink href={`/dashboard/domains/orders/${item.order_id}`}>Open order</TextLink>{item.status === "stored" && !item.read_at && <button type="button" className="font-semibold underline" disabled={action.busy} onClick={() => void action.run("patch_api_my_domains_notifications_delivery_read", z.object({ read: z.boolean() }), { path: { delivery: item.id } }, { onSuccess: notes.reload })}>Mark as read</button>}</div></li>)}</ul>
      <Pager pagination={notes.pagination} disabled={notes.loading} onPage={setPage} /></QueryState></Panel>
    <Preferences />
  </div>;
}
