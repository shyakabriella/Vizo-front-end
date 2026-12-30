"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { CloudInvoices } from "@/features/cloud/invoices";
import { cloudStatus, day, serverBadge } from "@/features/cloud/status";
import { Badge, Feedback, Field, Notice, PageHeader, Panel, styles, TextLink } from "@/features/vizo-domains/shared/ui";
import { type CloudProduct, readCloudPrices } from "@/lib/cloud-products";
import { api } from "@/lib/api";
import { type CheckForm, type CloudAccount, cloudError, createCloudOrder, getCloudAccount, obstacleText, rwf, sendCloudCheck } from "@/services/cloud.service";

export default function CloudDashboardPage() {
  const [account, setAccount] = useState<CloudAccount | null>(null);
  const [products, setProducts] = useState<CloudProduct[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getCloudAccount(), api.get("/cloud/products")]).then(
      ([data, prices]) => {
        if (!active) return;
        setAccount(data);
        setProducts(readCloudPrices(prices.data).products);
      },
      (reason) => active && setError(cloudError(reason)),
    );
    return () => {
      active = false;
    };
  }, []);

  // Finished orders are in the invoices below.
  const orders = account?.orders.filter((order) => !["active", "completed", "expired"].includes(order.status) || order.payment?.confirming) ?? [];

  return <div className="mx-auto max-w-5xl space-y-6">
    <PageHeader eyebrow="Vizo Cloud" title="Cloud servers" description="Order a server, pay with Mobile Money and see its address here." />
    <Feedback error={error} />
    {!account ? !error && <p role="status" className="text-sm text-slate-600">Loading…</p> : <>
      {account.servers.length > 0 && <Panel title="Your servers"><ul className="divide-y divide-slate-100">{account.servers.map((server) => <li key={server.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
        <div className="min-w-0"><TextLink href={`/dashboard/cloud/servers/${server.id}`}>{server.label}</TextLink>
          <p className="mt-0.5 text-slate-600">{server.product.name}, {server.system}{server.ip ? `, ${server.ip}` : ""}, paid until {day(server.paid_until)}</p></div>
        <Badge {...serverBadge(server)} /></li>)}</ul></Panel>}
      {orders.length > 0 && <Panel title="Orders"><ul className="divide-y divide-slate-100">{orders.map((order) => <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
        <div className="min-w-0"><TextLink href={`/dashboard/cloud/${order.id}`}>{order.label}</TextLink>
          <p className="mt-0.5 text-slate-600">{order.purpose === "renewal" ? "Renewal" : "New server"}, {order.product.name}, {rwf(order.amount_rwf)}</p></div>
        <Badge label={cloudStatus[order.status].label} tone={cloudStatus[order.status].tone} /></li>)}</ul></Panel>}
      {account.obstacle ? <Notice>{obstacleText(account.obstacle)}</Notice> : null}
      {account.check?.status === "approved"
        ? !account.obstacle && products.length > 0 && <NewOrder account={account} products={products} />
        : <IdentityCheck check={account.check} onSent={setAccount} />}
      <CloudInvoices />
    </>}
  </div>;
}

function IdentityCheck({ check, onSent }: { check: CloudAccount["check"]; onSent: (account: CloudAccount) => void }) {
  const [form, setForm] = useState<CheckForm>({ kind: "person", name: "", number: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const business = form.kind === "business";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onSent(await sendCloudCheck({ ...form, number: form.number.replace(/\s+/g, "") }));
    } catch (reason) {
      setError(cloudError(reason));
    } finally {
      setBusy(false);
    }
  }

  if (check?.status === "pending") return <Notice>We are checking your details. You can order as soon as Vizo approves them.</Notice>;

  return <Panel title="Identity check" description="We check who uses our servers before the first order. This protects all customers against abuse.">
    {check?.status === "rejected" && <Notice tone="warning">Your details were not approved: {check.note} You can correct them below.</Notice>}
    <form onSubmit={submit} className="max-w-md space-y-4">
      <Field label="Who orders?">{(id) => <select id={id} className={styles.input} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as CheckForm["kind"] })}><option value="person">A person</option><option value="business">A registered business</option></select>}</Field>
      <Field label={business ? "Registered business name" : "Full name, as on your ID"}>{(id) => <input id={id} required minLength={3} maxLength={120} className={styles.input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
      <Field label={business ? "TIN (9 digits)" : "National ID or passport number"}>{(id) => <input id={id} required autoComplete="off" maxLength={24} className={styles.input} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />}</Field>
      <Field label="Phone number">{(id) => <input id={id} required type="tel" autoComplete="tel" maxLength={18} className={styles.input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}</Field>
      <p className="text-xs text-slate-600">Only Vizo administrators can see these details. We use them for this check and when a server is abused.</p>
      <Feedback error={error} />
      <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending…" : "Send for checking"}</button>
    </form>
  </Panel>;
}

function NewOrder({ account, products }: { account: CloudAccount; products: CloudProduct[] }) {
  const router = useRouter();
  const [code, setCode] = useState(products[0].code);
  const [months, setMonths] = useState(1);
  const [system, setSystem] = useState(Object.keys(account.systems)[0]);
  const [label, setLabel] = useState("");
  const [access, setAccess] = useState<"password" | "ssh">("password");
  const [key, setKey] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const amount = (products.find((p) => p.code === code) ?? products[0]).monthly * months;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const order = await createCloudOrder({ product: code, months, system, label: label.trim(), access, ssh_key: access === "ssh" ? key.trim() : undefined, amount, terms_version: account.terms_version, accepted });
      router.push(`/dashboard/cloud/${order.id}`);
    } catch (reason) {
      setError(cloudError(reason));
      setBusy(false);
    }
  }

  return <Panel title="Order a server"><form onSubmit={submit} className="space-y-5">
    <fieldset><legend className="text-sm font-medium text-slate-800">Size</legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">{products.map((p) => <label key={p.code} className={`cursor-pointer rounded-xl border p-4 text-sm ${code === p.code ? "border-indigo-600 bg-indigo-50" : "border-slate-300"}`}>
        <span className="flex items-center gap-2 font-semibold text-slate-900"><input type="radio" name="size" checked={code === p.code} onChange={() => setCode(p.code)} />{p.name}</span>
        <span className="mt-1 block text-slate-700">{p.cpu} vCPU, {p.ramGb} GB RAM, {p.diskGb} GB SSD</span>
        <span className="mt-1 block font-semibold text-slate-900">{rwf(p.monthly)} per month</span></label>)}</div></fieldset>
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Pay for">{(id) => <select id={id} className={styles.input} value={months} onChange={(e) => setMonths(Number(e.target.value))}>{account.months.map((m) => <option key={m} value={m}>{m === 1 ? "1 month" : `${m} months`}</option>)}</select>}</Field>
      <Field label="System">{(id) => <select id={id} className={styles.input} value={system} onChange={(e) => setSystem(e.target.value)}>{Object.entries(account.systems).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>}</Field>
      <Field label="Server name" hint="Only you see this name.">{(id, hint) => <input id={id} aria-describedby={hint} required minLength={2} maxLength={59} className={styles.input} value={label} onChange={(e) => setLabel(e.target.value)} />}</Field>
    </div>
    <Field label="Sign in with">{(id) => <select id={id} className={`${styles.input} sm:max-w-xs`} value={access} onChange={(e) => setAccess(e.target.value as "password" | "ssh")}><option value="password">A password that Vizo makes</option><option value="ssh">My SSH key</option></select>}</Field>
    {access === "ssh" && <Field label="Public SSH key" hint="Paste the public key only. Never send your private key.">{(id, hint) => <textarea id={id} aria-describedby={hint} required rows={3} maxLength={500} spellCheck={false} className={`${styles.input} font-mono`} value={key} onChange={(e) => setKey(e.target.value)} />}</Field>}
    <label className="flex items-start gap-3 text-sm text-slate-700"><input type="checkbox" required className="mt-1" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
      <span>I accept the <a href="/cloud/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-700 underline">Vizo Cloud terms</a>. I manage the server myself and backups are not included.</span></label>
    <Feedback error={error} />
    <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Making your order…" : `Continue to payment: ${rwf(amount)}`}</button>
  </form></Panel>;
}
