"use client";

import { useState } from "react";
import { z } from "zod";

import { Progress } from "../customer/order-detail";
import { SupportThread } from "../customer/support-thread";
import { formatDate, formatMoney, humanize } from "../shared/format";
import { assetRow, orderDetail, statusSchema } from "../shared/schemas";
import { actionLabel, orderStage, orderSteps, reasonText, shouldPoll } from "../shared/status";
import { Badge, Confirm, Facts, Feedback, Field, Notice, Panel, QueryState, styles, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

const price = z.object({ base: z.number(), markup: z.number(), fee: z.number(), discount: z.number(), tax: z.number(), rwf: z.number(), fx: z.string(), offer: z.object({ cost: z.string(), currency: z.string() }) });
const adminOrder = orderDetail.extend({ price });

export function AdminOrder({ id }: { id: string }) {
  const query = useDomainQuery("get_api_admin_domains_orders_id", adminOrder, { path: { id } }, { poll: (data) => shouldPoll(data.order) });
  const action = useDomainAction();
  const detail = query.data;
  if (!detail) return query.status === 404 ? <Notice tone="warning">Order not found.</Notice> : <QueryState query={query}>{null}</QueryState>;
  const { order, payment, asset } = detail;
  const stage = orderStage(order);
  const reconcilable = ["awaiting_payment", "processing", "completed"].includes(order.status) && !(order.purpose === "renewal" && order.status !== "awaiting_payment") || stage.key === "manual_review" || stage.key === "registrar_action";
  return <div className="space-y-6">
    <Panel title={order.name} description={stage.detail} actions={<Badge label={stage.label} tone={stage.tone} />}><Progress steps={orderSteps(order, asset?.ssl)} />{reasonText(order.reason) && <Notice tone="warning">{reasonText(order.reason)}</Notice>}
      <Facts items={[["Order", order.id], ["Customer", <TextLink key="c" href={`/admin/domains/customers/${order.user_id}`}>Customer {order.user_id}</TextLink>], ["Created", formatDate(order.created_at, true)], ["Type", humanize(order.purpose)], ["Business", detail.business?.name ?? "None"], ["Website", humanize(order.connection)], ["Terms", order.terms], ["Domain record", asset ? <TextLink key="a" href={`/admin/domains/portfolio/${asset.id}`}>Open domain</TextLink> : "Not registered"], ["Available", detail.actions.map(actionLabel).join(", ") || "None"]]} /></Panel>
    <Panel title="Payment"><Facts items={[["Invoice", payment.invoice.invoice_number], ["Invoice status", <Badge key="i" value={payment.invoice.status} />], ["Total", formatMoney(payment.invoice.total)], ["Paid", formatMoney(payment.invoice.amount_paid)], ["Transaction", payment.transaction?.public_id ?? "None"], ["Transaction status", payment.transaction ? <Badge key="t" value={payment.transaction.status} /> : "Not started"]]} /></Panel>
    <Panel title="Commercial breakdown" description="Internal. Customers only see the selling price."><Facts items={[["Registrar cost", `${detail.price.offer.cost} ${detail.price.offer.currency}`], ["Exchange rate", detail.price.fx], ["Cost in RWF", formatMoney(detail.price.base)], ["Markup", formatMoney(detail.price.markup)], ["Service fee", formatMoney(detail.price.fee)], ["Discount", formatMoney(detail.price.discount)], ["Tax", formatMoney(detail.price.tax)], ["Selling price", formatMoney(detail.price.rwf)]]} /></Panel>
    <Panel title="Controlled operations" description="Reconciliation reads the provider's status. It never repeats a payment or a registration."><Feedback error={action.error} notice={action.notice} />
      <div className="flex flex-wrap gap-3"><button type="button" className={styles.secondary} disabled={query.loading} onClick={query.reload}>Refresh</button>
        {reconcilable && <Confirm tone="primary" label="Reconcile with provider" confirmLabel="Reconcile" disabled={action.busy} message={`Ask the provider for the current status of ${order.name}?`} onConfirm={() => void action.run("post_api_admin_domains_orders_id_reconcile", statusSchema, { path: { id } }, { success: "Reconciliation requested.", onSuccess: query.reload, onError: query.reload })} />}
        {stage.key === "renewal_processing" && asset && <TextLink href={`/admin/domains/portfolio/${asset.id}`}>1. Check the registrar expiry</TextLink>}
        {stage.key === "renewal_processing" && <Confirm tone="primary" label="2. Confirm renewal" confirmLabel="Confirm renewal" disabled={action.busy} message="The server accepts this only when a newer expiry date was read from the registrar after payment." onConfirm={() => void action.run("post_api_admin_domains_orders_id_confirm_renewal", statusSchema, { path: { id } }, { success: "Renewal confirmed.", onSuccess: query.reload, onError: query.reload })} />}
        {(stage.key === "renewal_processing" || stage.key === "registration_failed" && order.purpose === "registration") && <Confirm tone="primary" label="Open again after a failed attempt" confirmLabel="Check and open again" phrase={order.name} disabled={action.busy} message={order.purpose === "renewal" ? "The server first reads the registrar. The renewal is sent again only when the expiry date has not changed and at least 30 minutes have passed." : "The server first asks the registrar. Only when nothing was registered for this order, the customer can accept a new price without paying again."} onConfirm={() => void action.run("post_api_admin_domains_orders_id_retry", statusSchema, { path: { id } }, { success: order.purpose === "renewal" ? "The renewal was sent again." : "The customer can now continue this order.", onSuccess: query.reload, onError: query.reload })} />}
      </div>{detail.requests.length > 0 && <p className="text-sm">Open requests: {detail.requests.map((item) => `${humanize(item.operation)} (${humanize(item.status)})`).join(", ")}. <TextLink href="/admin/domains/operations">Review requests</TextLink></p>}</Panel>
    <SupportThread admin order={id} />
  </div>;
}

const adminAsset = z.object({ order: z.string(), owner: z.object({ user: z.object({ id: z.number(), name: z.string(), email: z.string() }), businesses: z.array(z.object({ name: z.string() })) }), asset: assetRow.extend({ registrar_state: z.record(z.string(), z.unknown()).nullable() }) });

export function AdminAsset({ id }: { id: number }) {
  const query = useDomainQuery("get_api_admin_domains_assets_asset", adminAsset, { path: { asset: id } });
  const action = useDomainAction();
  const [zone, setZone] = useState("");
  const [cost, setCost] = useState("");
  const [evidence, setEvidence] = useState("");
  const data = query.data;
  if (!data) return query.status === 404 ? <Notice tone="warning">Domain not found.</Notice> : <QueryState query={query}>{null}</QueryState>;
  const { asset, owner } = data;
  return <div className="space-y-6">
    <Panel title={asset.name} actions={<Badge value={asset.lifecycle} />}><Facts items={[["Owner", <TextLink key="o" href={`/admin/domains/customers/${owner.user.id}`}>{owner.user.name}</TextLink>], ["Owner email", owner.user.email], ["Registered", formatDate(asset.registered_at)], ["Expires", formatDate(asset.expires_at)], ["DNS", <Badge key="d" value={asset.dns} />], ["SSL", <Badge key="s" value={asset.ssl} />], ["Certificate expires", formatDate(asset.certificate_expiry)], ["Last check", formatDate(asset.checked_at, true)], ["Sync error", asset.sync_error ? humanize(asset.sync_error) : "None"], ["Order", <TextLink key="r" href={`/admin/domains/orders/${data.order}`}>View order and history</TextLink>]]} /></Panel>
    <Panel title="Registrar evidence" description="Last values read from the registrar.">{asset.registrar_state ? <Facts items={Object.entries(asset.registrar_state).map(([key, value]) => [humanize(key), value === null ? "Not reported" : String(value)])} /> : <p className="text-sm text-slate-600">No registrar evidence has been stored yet.</p>}</Panel>
    <Feedback error={action.error} notice={action.notice} />
    <button type="button" className={styles.secondary} disabled={action.busy} onClick={() => void action.run("post_api_admin_domains_orders_id_reconcile", statusSchema, { path: { id: data.order } }, { success: "Registrar check requested. Compare the expiry date above before confirming a renewal.", onSuccess: query.reload, onError: query.reload })}>Check registrar now</button>
    <Panel title="Prepare a renewal quotation" description="Enter the renewal cost confirmed by the registrar. The selling price uses the current price rules and is valid for 10 minutes."><div className="grid gap-4 sm:grid-cols-2">
      <Field label="Registrar cost in USD">{(field) => <input id={field} inputMode="decimal" maxLength={8} className={styles.input} value={cost} onChange={(event) => setCost(event.target.value)} />}</Field><Field label="Evidence reference" hint="Letters, numbers, hyphens and underscores.">{(field, hint) => <input id={field} aria-describedby={hint} maxLength={80} className={styles.input} value={evidence} onChange={(event) => setEvidence(event.target.value)} />}</Field></div>
      <Confirm tone="primary" label="Create renewal quotation" confirmLabel="Create quotation" disabled={action.busy || asset.lifecycle !== "active" || !/^\d{1,5}(\.\d{1,2})?$/.test(cost) || !/^[A-Za-z0-9_-]+$/.test(evidence)} message={`Offer ${owner.user.name} a one-year renewal of ${asset.name} based on ${cost} USD? Any earlier renewal quotation expires.`} onConfirm={() => void action.run("post_api_admin_domains_assets_asset_renewal_quote", z.object({ id: z.string(), price: z.object({ rwf: z.number() }) }), { path: { asset: id }, body: { cost_usd: cost, evidence } }, { success: "Renewal quotation created.", onSuccess: () => { setCost(""); setEvidence(""); } })} /></Panel>
    <Panel title="Dedicated Cloudflare zone" description="Links an existing zone after checking its name and account. It does not create a zone."><Field label="Zone identifier">{(field) => <input id={field} maxLength={32} autoComplete="off" spellCheck={false} className={styles.input} value={zone} onChange={(event) => setZone(event.target.value.trim())} />}</Field>
      <Confirm tone="primary" label="Verify and link zone" confirmLabel="Link zone" phrase={asset.name} disabled={action.busy || !/^[a-zA-Z0-9]{32}$/.test(zone)} message="A linked zone cannot be replaced here." onConfirm={() => void action.run("post_api_admin_domains_assets_asset_zone", statusSchema, { path: { asset: id }, body: { zone } }, { success: "Zone verified and linked.", onSuccess: () => { setZone(""); query.reload(); } })} /></Panel>
  </div>;
}
