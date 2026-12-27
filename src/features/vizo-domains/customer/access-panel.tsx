"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { api } from "@/lib/api";
import { formatDate } from "../shared/format";
import { Badge, Confirm, Feedback, Field, Notice, Panel, QueryState, styles, Table } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { BusinessPicker, type Business } from "./business-choice";

const grant = z.object({ id: z.number(), user_id: z.number(), business_id: z.number(), rights: z.array(z.string()), expires_at: z.string().nullable(), revoked_at: z.string().nullable() });
const grants = z.array(grant);
const member = z.object({ id: z.number(), name: z.string(), role: z.string(), is_active: z.boolean(), is_owner: z.boolean(), joined_at: z.string().nullish() });
const team = z.object({ data: z.object({ members: z.array(member) }) });
type Member = z.infer<typeof member>;
const rights: [string, string][] = [["overview", "View domain"], ["dns", "View DNS"], ["dns_write", "Change DNS"], ["website", "Manage website connection"], ["ssl", "View SSL"], ["analytics", "View traffic"]];

function TeamSelect({ business, value, onChange }: { business: Business; value: number | null; onChange: (id: number) => void }) {
  const [state, setState] = useState<{ members: Member[]; error: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api.get(`/businesses/${encodeURIComponent(business.public_id)}/team`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setState({ members: team.parse(data).data.members.filter((item) => item.is_active && item.role === "manager" && !item.is_owner && item.joined_at), error: "" }); })
      .catch(() => { if (!controller.signal.aborted) setState({ members: [], error: "The team could not be loaded." }); });
    return () => controller.abort();
  }, [business.public_id]);
  if (!state) return <p role="status" className="text-sm">Loading team…</p>;
  if (state.error) return <Notice tone="danger">{state.error}</Notice>;
  if (!state.members.length) return <Notice>This business has no active managers to share with.</Notice>;
  return <Field label="Manager">{(id) => <select id={id} className={styles.input} value={value ?? ""} onChange={(event) => onChange(Number(event.target.value))}><option value="" disabled>Choose a manager</option>{state.members.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}</Field>;
}

export function AccessPanel({ asset }: { asset: number }) {
  const query = useDomainQuery("get_api_my_domains_asset_members", grants, { path: { asset } });
  const action = useDomainAction();
  const [business, setBusiness] = useState<Business | null>(null);
  const [user, setUser] = useState<number | null>(null);
  const [chosen, setChosen] = useState<string[]>(["overview"]);
  const [days, setDays] = useState("30");

  function share(event: React.FormEvent) {
    event.preventDefault();
    if (!business || !user || !chosen.length) return;
    void action.run("post_api_my_domains_asset_members", grants, { path: { asset }, body: { business_id: business.id, user_id: user, rights: chosen, expires_at: new Date(Date.now() + Number(days) * 86_400_000).toISOString() } }, { success: "Access granted.", onSuccess: () => { setUser(null); query.reload(); }, onError: query.reload });
  }

  return <Panel title="Shared access" description="Give a manager of one of your businesses limited, temporary access. Ownership, billing, renewal and transfers are never shared.">
    <Feedback error={action.error} notice={action.notice} />
    <QueryState query={query} empty="This domain is not shared."><Table caption="People with access" rows={query.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Member", cell: (row) => `Member ${row.user_id}` }, { label: "Access", cell: (row) => row.rights.map((item) => rights.find(([key]) => key === item)?.[1] ?? item).join(", ") }, { label: "Until", cell: (row) => formatDate(row.expires_at) },
      { label: "Status", cell: (row) => <Badge label={row.revoked_at ? "Revoked" : "Granted"} tone={row.revoked_at ? "neutral" : "success"} /> },
      { label: "Action", cell: (row) => row.revoked_at ? "None" : <Confirm label="Revoke" disabled={action.busy} message="Remove this person's access now?" onConfirm={() => void action.run("delete_api_my_domains_asset_members_member", z.object({ revoked: z.boolean() }), { path: { asset, member: row.user_id } }, { success: "Access revoked.", onSuccess: query.reload, onError: query.reload })} /> },
    ]} /></QueryState>
    <form onSubmit={share} className="space-y-4 border-t border-slate-100 pt-4"><h3 className="font-semibold">Share with a manager</h3>
      <BusinessPicker name="access-business" value={business} onChange={(value) => { setBusiness(value); setUser(null); }} />
      {business && <TeamSelect key={business.public_id} business={business} value={user} onChange={setUser} />}
      <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 text-sm font-medium">Allowed actions</legend>{rights.map(([value, label]) => <label key={value} className="flex items-center gap-3 text-sm"><input type="checkbox" checked={chosen.includes(value)} onChange={(event) => setChosen((current) => event.target.checked ? [...current, value] : current.filter((item) => item !== value))} />{label}</label>)}</fieldset>
      <Field label="Access period">{(id) => <select id={id} className={styles.input} value={days} onChange={(event) => setDays(event.target.value)}><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="360">360 days</option></select>}</Field>
      <button type="submit" className={styles.primary} disabled={!business || !user || !chosen.length || action.busy}>Grant access</button>
    </form>
  </Panel>;
}
