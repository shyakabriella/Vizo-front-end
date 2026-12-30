"use client";

import { useEffect, useState } from "react";

import { Badge, Confirm, Feedback, Notice, PageHeader, Panel, styles, TextLink } from "@/features/vizo-domains/shared/ui";
import { type AdminCloudOrders, cloudError, getAdminCloudOrders, refundCloudOrder, retryCloudOrder, returnCloudPayment, reviewCloudCheck, rwf, setCloudSales } from "@/services/cloud.service";

/** One text and one action, for a refund reference or the reason of a refusal. */
function WithText({ label, button, busy, onSend }: { label: string; button: string; busy: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  return <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); onSend(text.trim()); }}>
    <input aria-label={label} placeholder={label} required maxLength={300} className={`${styles.input} max-w-64`} value={text} onChange={(event) => setText(event.target.value)} />
    <button type="submit" className={styles.secondary} disabled={busy}>{button}</button>
  </form>;
}

export default function AdminCloudOrdersPage() {
  const [data, setData] = useState<AdminCloudOrders | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAdminCloudOrders().then((next) => active && setData(next), (reason) => active && setError(cloudError(reason)));
    return () => { active = false; };
  }, []);

  async function run(work: Promise<AdminCloudOrders>) {
    setBusy(true);
    setError("");
    try {
      setData(await work);
    } catch (reason) {
      setError(cloudError(reason));
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx-auto max-w-[1200px] space-y-6 px-6 py-7 sm:px-8">
    <PageHeader eyebrow="Vizo Cloud" title="Server orders"><TextLink href="/admin/cloud/servers">Servers, costs and income</TextLink><TextLink href="/admin/cloud">Prices</TextLink></PageHeader>
    <Feedback error={error} />
    {!data ? !error && <p role="status" className="text-sm text-slate-600">Loading…</p> : <>
      <Panel title="Sales" actions={<Badge label={data.sales.open ? "Open" : "Closed"} tone={data.sales.open ? "success" : "neutral"} />}>
        <p className="text-sm text-slate-700">{data.sales.today} of {data.sales.daily} servers paid in the last 24 hours. Last change: {data.sales.reason}. While sales are closed, only administrators can order.</p>
        {data.sales.missing.length > 0 && <Notice tone="warning">The Contabo login is missing on the server: {data.sales.missing.join(", ")}. Nobody can order.</Notice>}
        {data.sales.open ? <Confirm label="Close sales" message="New orders stop. Paid orders are still finished." disabled={busy} onConfirm={() => void run(setCloudSales(false))} />
          : <Confirm label="Open sales to customers" tone="primary" message="Every approved customer can then order. Each paid order buys a real server at Contabo." disabled={busy || data.sales.missing.length > 0} onConfirm={() => void run(setCloudSales(true))} />}
      </Panel>
      {data.reviews.length > 0 && <Panel title="Payments to send back" description="This money arrived for a closed or already paid order. Send it back first, then save the reference.">
        <ul className="divide-y divide-slate-100">{data.reviews.map((p) => <li key={p.id} className="space-y-2 py-3 text-sm"><p>{rwf(p.amount_rwf)} from {p.phone}, {p.problem.replaceAll("_", " ")}, order {p.order_id}</p>
          <WithText label="Refund reference" button="Save as sent back" busy={busy} onSend={(text) => void run(returnCloudPayment(p.id, text))} /></li>)}</ul></Panel>}
      <Panel title="Identity checks">{data.checks.length === 0 ? <p className="text-sm text-slate-600">No customers yet.</p> : <ul className="divide-y divide-slate-100">{data.checks.map((c) => <li key={c.id} className="space-y-2 py-3 text-sm">
        <p className="flex flex-wrap items-center gap-2"><strong>{c.name}</strong> <Badge label={c.status} tone={c.status === "approved" ? "success" : c.status === "pending" ? "warning" : "danger"} /></p>
        <p className="break-words text-slate-600">{c.kind === "business" ? "TIN" : "ID or passport"} {c.number}, phone {c.phone}, account {c.user.name} ({c.user.email}){c.note ? `, note: ${c.note}` : ""}</p>
        <div className="flex flex-wrap gap-2">{c.status !== "approved" && <button type="button" className={styles.primary} disabled={busy} onClick={() => void run(reviewCloudCheck(c.id, "approved"))}>Approve</button>}
          {c.status !== "rejected" && <WithText label="Reason for the customer" button="Refuse" busy={busy} onSend={(text) => void run(reviewCloudCheck(c.id, "rejected", text))} />}</div></li>)}</ul>}</Panel>
      <Panel title="Orders">{data.orders.length === 0 ? <p className="text-sm text-slate-600">No orders yet.</p> : <ul className="divide-y divide-slate-100">{data.orders.map((o) => <li key={o.id} className="space-y-2 py-3 text-sm">
        <p className="flex flex-wrap items-center gap-2"><strong>{o.label}</strong> <Badge label={o.status.replaceAll("_", " ")} tone={["active", "completed"].includes(o.status) ? "success" : o.status === "held" ? "danger" : "neutral"} />{o.problem ? <span className="text-red-700">{o.problem.replaceAll("_", " ")}</span> : null}</p>
        <p className="break-words text-slate-600">{o.purpose === "renewal" ? "Renewal, " : ""}{o.product}, {o.months} month(s), customer pays {rwf(o.amount_rwf)}, Contabo costs about {rwf(o.cost_rwf)}. {o.user.name} ({o.user.email})</p>
        <p className="break-all text-slate-600">Order {o.id}{o.contabo_id ? `, Contabo ${o.contabo_id} ${o.contabo_name ?? ""}` : ""}{o.ip ? `, ${o.ip}` : ""}{o.paid_until ? `, paid until ${o.paid_until.slice(0, 10)}` : ""}{o.refund_reference ? `, refund ${o.refund_reference}` : ""}</p>
        {o.status === "held" && !o.has_server && <div className="flex flex-wrap items-start gap-2">
          <Confirm label="Try again" tone="primary" message="Vizo first looks for a server of this order. If there is none, it buys one at Contabo." disabled={busy} onConfirm={() => void run(retryCloudOrder(o.id))} />
          <WithText label="Refund reference" button="Save refund" busy={busy} onSend={(text) => void run(refundCloudOrder(o.id, text))} /></div>}</li>)}</ul>}</Panel>
    </>}
  </div>;
}
