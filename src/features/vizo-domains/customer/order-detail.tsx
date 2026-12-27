"use client";

import { z } from "zod";

import { formatDate, formatMoney, humanize } from "../shared/format";
import { billingRow, customerOrderDetail, statusSchema } from "../shared/schemas";
import { actionLabel, connectionState, orderStage, orderSteps, reasonText, shouldPoll, type Step } from "../shared/status";
import { Badge, Confirm, Facts, Feedback, Notice, PageHeader, Panel, QueryState, styles, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { HeldOrder } from "./held-order";
import { PaymentPanel } from "./payment-panel";
import { SupportThread } from "./support-thread";

const marks: Record<Step["state"], [string, string]> = {
  done: ["Done", "bg-emerald-600 text-white"], current: ["In progress", "bg-indigo-600 text-white"], waiting: ["Waiting", "bg-slate-200 text-slate-600"], failed: ["Not completed", "bg-red-600 text-white"],
};

export function Progress({ steps }: { steps: Step[] }) {
  return <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{steps.map((step, index) => <li key={step.label} className="flex items-center gap-3" aria-current={step.state === "current" ? "step" : undefined}>
    <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${marks[step.state][1]}`}>{index + 1}</span>
    <span className="text-sm"><span className="block font-medium">{step.label}</span><span className="text-xs text-slate-600">{marks[step.state][0]}</span></span></li>)}</ol>;
}

export function DomainOrder({ id }: { id: string }) {
  const query = useDomainQuery("get_api_my_domains_orders_id", customerOrderDetail, { path: { id } }, { poll: (data) => shouldPoll(data.order) });
  const paid = query.data?.payment.transaction?.paid_at;
  const receipts = useDomainQuery("get_api_my_domains_billing_kind", z.array(billingRow), { path: { kind: "receipts" }, query: { order: id } }, { enabled: Boolean(paid) });
  const cancel = useDomainAction();
  const detail = query.data;
  if (!detail) return <div className="space-y-6"><PageHeader title="Domain order" />
    {query.status === 404 ? <Notice tone="warning">This order does not exist in your account. <TextLink href="/dashboard/domains/orders">View your orders</TextLink></Notice> : <QueryState query={query}>{null}</QueryState>}</div>;

  const { order, asset, business } = detail;
  const stage = orderStage(order);
  const receipt = receipts.data?.[0]?.receipt_number;
  const waiting = shouldPoll(order);

  return <div className="space-y-6">
    <PageHeader title={order.name} eyebrow={humanize(order.purpose)} description={stage.detail}>
      <Badge label={stage.label} tone={stage.tone} />
      <button type="button" className={styles.secondary} disabled={query.loading} onClick={query.reload}>{query.loading ? "Checking…" : "Refresh status"}</button>
    </PageHeader>
    {query.error && <Notice tone="danger">{query.error} The last known status is shown.</Notice>}
    {reasonText(order.reason) && <Notice tone="warning">{reasonText(order.reason)}</Notice>}

    <Panel title="Progress"><div aria-live="polite"><Progress steps={orderSteps(order, asset?.ssl)} /></div>
      {waiting && <p className="text-xs text-slate-600">This page checks for updates automatically for up to 15 minutes. You can close it safely.</p>}</Panel>

    <HeldOrder detail={detail} onChange={query.reload} />
    <PaymentPanel detail={detail} onChange={query.reload} />

    <Panel title="Order details" actions={asset && order.purpose === "registration" ? <TextLink href={`/dashboard/domains/manage/${asset.id}`}>Manage domain</TextLink> : undefined}>
      <Facts items={[
        ["Order reference", order.id], ["Created", formatDate(order.created_at, true)], ["Amount", formatMoney(order.rwf)], ["Terms accepted", `${order.terms}, ${formatDate(order.accepted_at)}`],
        ["Registration status", <Badge key="r" value={order.registration} />], ["Website", business ? `${business.name}: ${connectionState(order.connection).label}` : connectionState(order.connection).label],
        ["DNS", asset ? humanize(asset.dns) : "After registration"], ["SSL", asset ? humanize(asset.ssl) : "After registration"], ["Domain expires", asset ? formatDate(asset.expires_at) : "After registration"],
        ...(receipt ? [["Receipt", receipt] as [string, string]] : []),
      ]} />
      {detail.actions.length > 0 && <p className="text-sm text-slate-700">Next: {detail.actions.map(actionLabel).join(". ")}.</p>}
      {detail.requests.length > 0 && <><Feedback error={cancel.error} notice={cancel.notice} /><ul className="space-y-2">{detail.requests.map((request) => <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
        <span>{humanize(request.operation)} request <Badge value={request.status} /></span>
        {["pending", "information_required"].includes(request.status) && <Confirm label="Cancel request" disabled={cancel.busy} message={`Cancel the ${request.operation.replaceAll("_", " ")} request?`} onConfirm={() => void cancel.run("delete_api_my_domains_requests_requestId", statusSchema, { path: { requestId: request.id } }, { success: "Request cancelled.", onSuccess: query.reload, onError: query.reload })} />}
      </li>)}</ul></>}
    </Panel>
    <SupportThread order={order.id} />
  </div>;
}
