"use client";

import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import { getApiErrorMessage } from "@/lib/api";
import {
  type AdminCloudPricing,
  type AdminCloudProduct,
  type CloudHistoryRow,
  type CloudPricingForm,
  getCloudPricing,
  previewCloudPricing,
  saveCloudPricing,
} from "@/services/admin-cloud.service";

type Fields = {
  rate: string;
  margin: string;
  fee: string;
  vat: boolean;
  products: Record<number, { cost: string; visible: boolean }>;
};

const rwf = (amount: number) => `RWF ${amount.toLocaleString("en-US")}`;

function toFields(data: AdminCloudPricing): Fields {
  return {
    rate: String(data.eur_rate),
    margin: String(data.margin_percent),
    fee: String(data.fee_percent),
    vat: data.vat_enabled,
    products: Object.fromEntries(data.products.map((p) => [p.id, { cost: String(p.cost_eur), visible: p.is_visible }])),
  };
}

function toForm(fields: Fields): CloudPricingForm {
  return {
    eur_rate: Number(fields.rate),
    margin_percent: Number(fields.margin),
    fee_percent: Number(fields.fee),
    vat_enabled: fields.vat,
    products: Object.entries(fields.products).map(([id, p]) => ({ id: Number(id), cost_eur: Number(p.cost), is_visible: p.visible })),
  };
}

const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function AdminCloudPage() {
  const [saved, setSaved] = useState<Fields | null>(null);
  const [fields, setFields] = useState<Fields | null>(null);
  const [products, setProducts] = useState<AdminCloudProduct[]>([]);
  const [history, setHistory] = useState<CloudHistoryRow[]>([]);
  const [shown, setShown] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function accept(data: AdminCloudPricing & { history: CloudHistoryRow[] }) {
    const next = toFields(data);
    setSaved(next);
    setFields(next);
    setProducts(data.products);
    setHistory(data.history);
    setShown(JSON.stringify(toForm(next)));
  }

  useEffect(() => {
    let active = true;
    getCloudPricing().then(
      (data) => active && accept(data),
      (reason) => active && setError(getApiErrorMessage(reason, "The prices could not be loaded.")),
    );
    return () => {
      active = false;
    };
  }, []);

  const body = useMemo(() => (fields ? JSON.stringify(toForm(fields)) : ""), [fields]);
  const changed = Boolean(saved) && body !== JSON.stringify(toForm(saved as Fields));
  // The calculation on the screen belongs to exactly these values.
  const current = body !== "" && body === shown;

  // The site calculates every preview, so this page and the public page can never disagree.
  useEffect(() => {
    if (!body || body === shown) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      previewCloudPricing(JSON.parse(body) as CloudPricingForm, controller.signal).then(
        (data) => {
          setProducts(data.products);
          setShown(body);
          setError("");
        },
        (reason) => {
          if (!controller.signal.aborted) setError(getApiErrorMessage(reason, "The new prices could not be calculated."));
        },
      );
    }, 500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [body, shown]);

  function change(next: Partial<Fields>) {
    setMessage("");
    setFields((old) => (old ? { ...old, ...next } : old));
  }

  function changeProduct(id: number, next: Partial<Fields["products"][number]>) {
    if (fields) change({ products: { ...fields.products, [id]: { ...fields.products[id], ...next } } });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!fields || !current) return;
    const list = products.map((p) => `${p.name}: ${fields.products[p.id].visible ? rwf(p.calculation.price) : "hidden"}`).join("\n");
    if (!window.confirm(`Show these monthly prices on the public page?\n\n${list}`)) return;
    setSaving(true);
    setError("");
    try {
      accept(await saveCloudPricing(toForm(fields)));
      setMessage("Saved. The public page shows the new prices within about a minute.");
    } catch (reason) {
      setError(getApiErrorMessage(reason, "The prices could not be saved."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-7 sm:px-8">
      <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">Revenue management</p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">Cloud server prices</h1>
      <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-slate-500">
        Prices are calculated from the Contabo cost and shown on the public cloud page. <Link href="/admin/cloud/orders" className="font-semibold text-indigo-600 underline">Orders, identity checks and the sales switch</Link>. <Link href="/admin/cloud/servers" className="font-semibold text-indigo-600 underline">Servers, costs and income</Link>.
      </p>

      {message ? (
        <p role="status" className="mt-5 flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
          <CheckCircle2 size={16} aria-hidden /> {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-5 flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-[13px] text-red-800">
          <CircleAlert size={16} aria-hidden /> {error}
        </p>
      ) : null}

      {!fields ? (
        error ? null : (
          <p className="mt-10 flex items-center gap-2 text-[13px] text-slate-500">
            <Loader2 size={16} className="animate-spin" aria-hidden /> Loading prices
          </p>
        )
      ) : (
        <form onSubmit={submit} className="mt-7 space-y-6">
          <fieldset className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <legend className="px-1 text-[14px] font-semibold text-slate-900">Price rules</legend>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-[12px] font-medium text-slate-700">
                Price of 1 euro (RWF)
                <input className={inputClass} type="number" inputMode="decimal" min={800} max={5000} step="0.01" required value={fields.rate} onChange={(e) => change({ rate: e.target.value })} />
              </label>
              <label className="text-[12px] font-medium text-slate-700">
                Margin on top of cost (%)
                <input className={inputClass} type="number" inputMode="decimal" min={0} max={300} step="0.01" required value={fields.margin} onChange={(e) => change({ margin: e.target.value })} />
              </label>
              <label className="text-[12px] font-medium text-slate-700">
                Mulla fee (%)
                <input className={inputClass} type="number" inputMode="decimal" min={0} max={20} step="0.01" required value={fields.fee} onChange={(e) => change({ fee: e.target.value })} />
              </label>
              <label className="flex items-center gap-2.5 text-[13px] font-medium text-slate-700 lg:mt-5">
                <input type="checkbox" className="size-4 accent-indigo-500" checked={fields.vat} onChange={(e) => change({ vat: e.target.checked })} />
                Add 18% VAT
              </label>
            </div>
            <p className="mt-4 text-[12px] text-slate-500">Prices are rounded up to the next 500 RWF. The euro price does not update by itself.</p>
          </fieldset>

          <div className="grid gap-6 md:grid-cols-2" aria-busy={!current}>
            {products.map((product) => {
              const values = fields.products[product.id];
              const c = product.calculation;
              const rows: Array<[string, number]> = [["Contabo cost", c.cost], ["Mulla fee", c.fee], ["VAT", c.vat], ["Profit", c.profit]];
              return (
                <section key={product.id} className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                  <h2 className="text-[16px] font-semibold text-slate-900">{product.name}</h2>
                  <p className="mt-1 text-[12px] text-slate-500">
                    {product.contabo_name} ({product.contabo_product}), {product.region}, {product.cpu} vCPU, {product.ram_gb} GB RAM, {product.disk_gb} GB SSD
                  </p>
                  <label className="mt-4 block text-[12px] font-medium text-slate-700">
                    Contabo price per month (EUR, without VAT)
                    <input className={inputClass} type="number" inputMode="decimal" min={0.5} max={2000} step="0.01" required value={values.cost} onChange={(e) => changeProduct(product.id, { cost: e.target.value })} />
                  </label>
                  <dl className={`mt-5 divide-y divide-slate-100 text-[13px] ${current ? "" : "opacity-50"}`}>
                    {rows.map(([label, amount]) => (
                      <div key={label} className="flex justify-between py-2">
                        <dt className="text-slate-500">{label}</dt>
                        <dd className="text-slate-800">{rwf(amount)}</dd>
                      </div>
                    ))}
                    <div className="flex justify-between py-2.5 font-semibold text-slate-900">
                      <dt>Customer pays per month</dt>
                      <dd>{rwf(c.price)}</dd>
                    </div>
                  </dl>
                  <label className="mt-3 flex items-center gap-2.5 text-[13px] text-slate-700">
                    <input type="checkbox" className="size-4 accent-indigo-500" checked={values.visible} onChange={(e) => changeProduct(product.id, { visible: e.target.checked })} />
                    Show on the public page
                  </label>
                </section>
              );
            })}
          </div>

          <button type="submit" disabled={!changed || !current || saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-5 text-[13px] font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
            Save prices
          </button>

          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-[14px] font-semibold text-slate-900">Last changes</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-[13px] text-slate-600">
              {history.map((row) => (
                <li key={row.id} className="py-3">
                  <span className="font-medium text-slate-800">{new Date(row.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>, {row.by ?? "first setup"}: 1 EUR = {row.eur_rate} RWF, margin {row.margin_percent}%, fee {row.fee_percent}%, VAT {row.vat_enabled ? "on" : "off"}
                  {row.prices ? ` (${Object.entries(row.prices).map(([name, p]) => `${name} ${p.visible ? rwf(p.price) : "hidden"}`).join(", ")})` : ""}
                </li>
              ))}
            </ul>
          </section>
        </form>
      )}
    </div>
  );
}
