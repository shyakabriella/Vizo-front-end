"use client";

import { type FormEvent, useEffect, useState } from "react";

import { Badge, Feedback, Notice, PageHeader, Panel, RowList, Stats, styles, TextLink } from "@/features/vizo-domains/shared/ui";
import type { Tone } from "@/features/vizo-domains/shared/status";
import { type AdminCloudServer, type AdminCloudServers, cloudError, getAdminCloudServers, ignoreCloudFinding, rwf } from "@/services/cloud.service";

const names: Record<string, { label: string; tone: Tone }> = {
  preparing: { label: "Preparing", tone: "info" }, active: { label: "Active", tone: "success" }, suspended: { label: "Stopped, not paid", tone: "warning" }, ended: { label: "Being erased", tone: "warning" },
  pool: { label: "Free", tone: "warning" }, cancelled: { label: "Cancelled", tone: "neutral" }, gone: { label: "Gone", tone: "neutral" },
};

function Money({ cost, income, profit, months }: { cost: number; income: number; profit: number; months?: number }) {
  return <span className="block text-right">{rwf(income)} in, {rwf(cost)} cost{months ? ` (${months} months)` : ""}<br /><strong className={profit < 0 ? "text-red-700" : "text-emerald-700"}>{profit < 0 ? "Loss" : "Profit"} {rwf(Math.abs(profit))}</strong></span>;
}

export default function AdminCloudServersPage() {
  const [data, setData] = useState<AdminCloudServers | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAdminCloudServers().then((next) => active && setData(next), (reason) => active && setError(cloudError(reason)));
    return () => { active = false; };
  }, []);

  async function ignore(id: number, reason: string) {
    setError("");
    try {
      setData(await ignoreCloudFinding(id, reason));
    } catch (problem) {
      setError(cloudError(problem));
    }
  }

  return <div className="mx-auto max-w-[1300px] space-y-6 px-6 py-7 sm:px-8">
    <PageHeader eyebrow="Vizo Cloud" title="Servers, costs and income" description="Income is what customers paid without the Mulla fee and VAT. Costs use the euro price and rate of the price page."><TextLink href="/admin/cloud/orders">Orders</TextLink><TextLink href="/admin/cloud">Prices</TextLink></PageHeader>
    <Feedback error={error} />
    {!data ? !error && <p role="status" className="text-sm text-slate-600">Loading…</p> : <>
      {!data.checked_at && <Notice tone="warning">Vizo has not compared its servers with Contabo yet. This starts when the Contabo login is saved, and then runs every hour.</Notice>}
      <Stats items={[["Income this month", rwf(data.month.income)], ["Contabo cost per month", rwf(data.month.cost)], ["Result per month", rwf(data.month.profit)], ["Income so far", rwf(data.total.income)], ["Contabo cost so far", rwf(data.total.cost)], ["Result so far", rwf(data.total.profit)]]} />
      {data.free.count > 0 && <Notice tone="warning"><strong>{data.free.count} server(s) cost money without a customer: {rwf(data.free.monthly_cost)} per month.</strong> Vizo gives free servers to the next customers. After 14 days without use it cancels them, at least 4 weeks before the next Contabo renewal.</Notice>}
      {data.findings.length > 0 && <Panel title="Needs attention"><ul className="divide-y divide-slate-100">{data.findings.map((f) => <li key={f.id} className="space-y-2 py-3 text-sm">
        <p><Badge label={f.kind === "no_customer" ? "Paid at Contabo, no customer" : "Not found at Contabo"} tone="danger" /> <span className="break-words">Contabo {f.contabo_id}: {f.detail}</span></p>
        {f.kind === "no_customer" && <OwnServer onSend={(reason) => void ignore(f.id, reason)} />}</li>)}</ul></Panel>}
      <Panel title="All servers">{data.servers.length === 0 ? <p className="text-sm text-slate-600">No servers yet.</p> : <RowList<AdminCloudServer> wide caption="Cloud servers" rows={data.servers} rowKey={(s) => s.id} columns={[
        { label: "Server", cell: (s) => <><strong>{s.label ?? "No customer"}</strong><br /><span className="text-xs text-slate-600">{s.contabo_name} ({s.contabo_id}), {s.size}, {s.ip}</span></> },
        { label: "Customer", cell: (s) => s.user ? <>{s.user.name}<br /><span className="text-xs text-slate-600">{s.user.email}</span></> : "None" },
        { label: "Status", cell: (s) => <><Badge {...(names[s.status] ?? { label: s.status, tone: "neutral" })} />{s.problem && <span className="block text-xs text-red-700">{s.problem.replaceAll("_", " ")}</span>}</> },
        { label: "Dates", cell: (s) => <span className="text-xs">{s.paid_until && <>Customer paid until {s.paid_until.slice(0, 10)}<br /></>}{s.cancel_date ? `Ends at Contabo ${s.cancel_date.slice(0, 10)}` : s.contabo_renews ? `Contabo renews ${s.contabo_renews}` : ""}</span> },
        { label: "Per month", cell: (s) => <Money {...s.month} /> }, { label: "So far", cell: (s) => <Money {...s.total} /> },
      ]} />}</Panel>
      {data.own.length > 0 && <Panel title="Your own servers in this account"><ul className="space-y-1 text-sm text-slate-700">{data.own.map((f) => <li key={f.id}>Contabo {f.contabo_id}: {f.detail} ({f.ignored})</li>)}</ul></Panel>}
      {data.checked_at && <p className="text-xs text-slate-500">Compared with Contabo: {new Date(data.checked_at).toLocaleString("en-GB")}</p>}
    </>}
  </div>;
}

function OwnServer({ onSend }: { onSend: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  return <form className="flex flex-wrap gap-2" onSubmit={(event: FormEvent) => { event.preventDefault(); onSend(reason.trim()); }}>
    <input aria-label="What is this server for?" placeholder="What is this server for?" required minLength={3} maxLength={200} className={`${styles.input} max-w-72`} value={reason} onChange={(event) => setReason(event.target.value)} />
    <button type="submit" className={styles.secondary}>This is my own server</button>
  </form>;
}
