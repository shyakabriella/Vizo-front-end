"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { cloudStatus } from "@/features/cloud/status";
import { MobileMoneyForm, MobileMoneyStatus } from "@/features/vizo-domains/customer/mobile-money";
import { Badge, Confirm, Facts, Feedback, Notice, PageHeader, Panel, TextLink } from "@/features/vizo-domains/shared/ui";
import type { MullaProvider } from "@/lib/mulla-payment";
import { type CloudOrder, cloudError, getCloudOrder, payCloudOrder, rwf, showCloudPassword } from "@/services/cloud.service";

const day = (value: string) => new Date(value).toLocaleDateString("en-GB", { dateStyle: "medium" });

export default function CloudOrderPage() {
  const { order: id } = useParams<{ order: string }>();
  const [order, setOrder] = useState<CloudOrder | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // While something is still going to change, the page asks again.
  const wait = !order ? 0 : order.payment?.status === "pending" ? 5_000 : order.status === "preparing" || order.status === "delayed" ? 20_000 : 0;

  useEffect(() => {
    let active = true;
    const load = () => getCloudOrder(id).then((data) => { if (active) { setOrder(data); setError(""); } }, (reason) => active && setError(cloudError(reason)));
    if (wait === 0) {
      void load();
      return () => { active = false; };
    }
    const timer = window.setInterval(load, wait);
    return () => { active = false; window.clearInterval(timer); };
  }, [id, wait]);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (reason) {
      setError(cloudError(reason));
    } finally {
      setBusy(false);
    }
  }

  const pay = (provider: MullaProvider, phone: string) => void run(async () => setOrder(await payCloudOrder(id, provider, phone, order!.amount_rwf)));
  const reveal = () => void run(async () => {
    setPassword((await showCloudPassword(id)).password);
    setOrder((old) => old && { ...old, password_ready: false });
  });

  return <div className="mx-auto max-w-4xl space-y-6">
    <PageHeader eyebrow="Vizo Cloud" title={order?.label ?? "Server order"}><TextLink href="/dashboard/cloud">All servers</TextLink></PageHeader>
    <Feedback error={error} />
    {!order ? !error && <p role="status" className="text-sm text-slate-600">Loading…</p> : <>
      <Panel title="Order" actions={<Badge label={cloudStatus[order.status].label} tone={cloudStatus[order.status].tone} />}>
        <Facts items={[["Size", `${order.product.name}: ${order.product.cpu} vCPU, ${order.product.ram_gb} GB RAM, ${order.product.disk_gb} GB SSD`], ["System", order.system], ["Location", order.product.region === "EU" ? "European Union" : order.product.region],
          ["Period", order.months === 1 ? "1 month" : `${order.months} months`], ["Total", `${rwf(order.amount_rwf)}${order.vat_rwf ? ", VAT included" : ""}`], ...(order.receipt ? [["Receipt", order.receipt] as [string, string]] : [])]} />
      </Panel>
      {order.status === "awaiting_payment" && <Panel title="Payment" description={`This price is valid until ${new Date(order.expires_at).toLocaleTimeString("en-GB", { timeStyle: "short" })}.`}>
        {order.payment && <MobileMoneyStatus payment={order.payment} />}
        {(!order.payment || order.payment.can_retry) && <MobileMoneyForm name={order.label} amount={rwf(order.amount_rwf)} busy={busy} retry={Boolean(order.payment)} onPay={pay}
          note="We prepare your server after payment. This usually takes less than 1 hour, and at most 24 hours. If we cannot deliver it, we send your money back." />}
      </Panel>}
      {order.status === "expired" && (order.payment?.confirming ? <Notice tone="warning">Your money arrived after this order closed. Do not pay again. Vizo will contact you.</Notice> : <Notice tone="warning">This order was not paid in time. <TextLink href="/dashboard/cloud">Make a new order</TextLink></Notice>)}
      {order.status === "preparing" && <Notice><p className="font-semibold">Your server is being prepared</p><p className="mt-1">This usually takes less than 1 hour, and at most 24 hours. We send you an email when it is ready.</p></Notice>}
      {order.status === "delayed" && <Notice tone="warning">There is a delay with your server. Vizo is working on it. Do not pay again. If we cannot deliver it, we send your money back.</Notice>}
      {order.status === "refunded" && <Notice>We sent your money back. Reference: {order.refund_reference}</Notice>}
      {order.status === "active" && <Panel title="Your server">
        <Facts items={[["Address", order.ip ?? ""], ["User", order.user], ["Paid until", order.paid_until ? day(order.paid_until) : ""]]} />
        <p className="text-sm text-slate-700">Sign in with: <code className="rounded bg-slate-100 px-1.5 py-0.5">ssh {order.user}@{order.ip}</code></p>
        {password ? <Notice tone="warning"><p className="font-semibold">Save this password now. It is not shown again.</p><p className="mt-2 select-all break-all font-mono text-base">{password}</p></Notice>
          : order.password_ready ? <Confirm label="Show the password" confirmLabel="Show it now" tone="primary" disabled={busy} message="The password is shown one time. Have a safe place ready to save it." onConfirm={reveal} />
            : <p className="text-sm text-slate-600">{order.access === "ssh" ? "Use your SSH key to sign in." : "The password was already shown. Contact Vizo support if you lost it."}</p>}
      </Panel>}
    </>}
  </div>;
}
