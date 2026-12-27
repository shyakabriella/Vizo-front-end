"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { button, Feedback, field, Panel } from "@/features/vizo-sites/ui";
import { amounts, checkoutKey, minorPrice, receipt, storefront } from "./contract";

import { commerceRequest as request } from "./request";

type Catalog = z.infer<typeof storefront>;
type Product = Catalog["items"][number];
type Line = { variant: string; quantity: number; modifiers: string[]; title: string };
type Receipt = z.infer<typeof receipt>;
type Method = "pickup" | "delivery";

export function Storefront({ initial, media }: { initial: Catalog; media: Record<string, string> }) {
  const [catalog, setCatalog] = useState(initial);
  const [location, setLocation] = useState(initial.locations[0]?.id ?? "");
  const [method, setMethod] = useState<Method>(initial.locations[0]?.pickup ? "pickup" : "delivery");
  const [zone, setZone] = useState(initial.locations[0]?.zones[0]?.public_id ?? "");
  const [category, setCategory] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState("");
  const [quote, setQuote] = useState<z.infer<typeof amounts>>();
  const [order, setOrder] = useState<Receipt>();
  const [reference, setReference] = useState("");
  const [token, setToken] = useState("");
  const [operation, setOperation] = useState<{ fingerprint: string; key: string }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const place = catalog.locations.find((item) => item.id === location);
  const deliveryZone = place?.zones.find((item) => item.public_id === zone);
  const categories = [...new Set(catalog.items.flatMap((item) => item.category_name ? [item.category_name] : []))];
  const cart = {
    location, fulfillment: method, ...(method === "delivery" && { zone }), ...(discount && { discount }),
    lines: lines.map(({ variant, quantity, modifiers }) => ({ variant, quantity, modifiers })),
  };

  async function run(task: () => Promise<void>) {
    setError("");
    setBusy(true);
    try { await task(); } catch (failure) { setError(failure instanceof Error ? failure.message : "The request failed."); }
    finally { setBusy(false); }
  }

  function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote) return;
    const form = new FormData(event.currentTarget);
    const input = {
      cart, confirmed: form.has("confirmed"), confirmed_total_minor: quote.total_minor, confirmed_currency: quote.currency,
      customer: { name: form.get("name"), phone: form.get("phone"), email: form.get("email") || null, email_consent: form.has("consent") },
      ...(method === "delivery" && { address: { address: form.get("address") } }),
      note: form.get("note") || null,
    };
    const fingerprint = JSON.stringify(input);
    const key = operation?.fingerprint === fingerprint ? operation.key : checkoutKey();
    setOperation({ fingerprint, key });
    void run(async () => {
      const created = await request(receipt, "checkout", input, key);
      setOrder(created);
      setReference(created.public_id);
      setToken(created.management_token ?? "");
      setLines([]);
      setQuote(undefined);
      setOperation(undefined);
    });
  }

  function track(action: "view" | "cancel") {
    void run(async () => {
      const next = await request(receipt, "manage", { reference, token, operation: action });
      setOrder(next);
    });
  }

  return <div className="space-y-5">
    <h1 className="text-2xl font-semibold">{catalog.items.some((item) => item.type === "menu_item") ? "Menu and ordering" : "Shop"}</h1>
    <Feedback error={error} />
    {place && <div className="flex flex-wrap gap-3">
      <label className="grid gap-1 text-sm">Branch
        <select className={field} value={location} onChange={(event) => {
          const selected = catalog.locations.find((item) => item.id === event.target.value);
          if (!selected) return;
          setLocation(selected.id); setMethod(selected.pickup ? "pickup" : "delivery");
          setZone(selected.zones[0]?.public_id ?? ""); setQuote(undefined);
        }}>{catalog.locations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </label>
      <label className="grid gap-1 text-sm">Fulfillment
        <select className={field} value={method} onChange={(event) => { setMethod(event.target.value as Method); setQuote(undefined); }}>
          {place.pickup && <option value="pickup">Pickup</option>}{place.delivery && <option value="delivery">Delivery</option>}
        </select>
      </label>
      {method === "delivery" && <label className="grid gap-1 text-sm">Delivery zone
        <select className={field} value={zone} onChange={(event) => { setZone(event.target.value); setQuote(undefined); }}>
          {place.zones.map((item) => <option key={item.public_id} value={item.public_id}>{item.name}</option>)}
        </select>
      </label>}
      {categories.length > 0 && <label className="grid gap-1 text-sm">Category
        <select className={field} value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">All categories</option>{categories.map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>}
    </div>}
    {method === "delivery" && deliveryZone && <p className="text-sm text-slate-700">
      Delivery fee {minorPrice(deliveryZone.delivery_fee_minor, catalog.currency)}
      {deliveryZone.free_delivery_above_minor !== null &&
        ` · Free from ${minorPrice(deliveryZone.free_delivery_above_minor, catalog.currency)}`}
      {deliveryZone.estimated_min_minutes !== null && deliveryZone.estimated_max_minutes !== null &&
        ` · Estimated delivery ${deliveryZone.estimated_min_minutes}–${deliveryZone.estimated_max_minutes} minutes`}
    </p>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
      <div className="space-y-3">
        {!place && <p>Ordering is currently unavailable.</p>}
        {catalog.items.length === 0 && <p>No products are available.</p>}
        {catalog.items.filter((item) => !category || item.category_name === category).map((item) =>
          <ProductCard key={item.public_id} item={item} currency={catalog.currency} image={media[item.public_id]}
            available={item.locations.some((assignment) => assignment.id === location && assignment[method])}
            add={(line) => { setLines((prior) => [...prior, line]); setQuote(undefined); }} />)}
        {catalog.last_page > 1 && <div className="flex items-center gap-2">
          <button type="button" className={field} disabled={busy || catalog.page <= 1} onClick={() => void run(async () => {
            setCatalog(await request(storefront, "catalog", { page: catalog.page - 1 })); setCategory("");
          })}>Previous</button>
          <span>Page {catalog.page} of {catalog.last_page}</span>
          <button type="button" className={field} disabled={busy || catalog.page >= catalog.last_page} onClick={() => void run(async () => {
            setCatalog(await request(storefront, "catalog", { page: catalog.page + 1 })); setCategory("");
          })}>Next</button>
        </div>}
      </div>
      <div className="space-y-4">
        <Panel title="Cart">
          {!lines.length && <p>Your cart is empty.</p>}
          {lines.map((line, index) => <div key={index} className="flex flex-wrap items-center justify-between gap-2">
            <span>{line.title}</span>
            <label className="text-sm">Quantity <input className={`${field} w-20`} type="number" min={1} max={100}
              value={line.quantity} onChange={(event) => {
                const quantity = event.target.valueAsNumber;
                if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) return;
                setLines((prior) => prior.map((row, i) => i === index ? { ...row, quantity } : row)); setQuote(undefined);
              }} /></label>
            <button type="button" className={field} onClick={() => { setLines((prior) => prior.filter((_, i) => i !== index)); setQuote(undefined); }}>Remove</button>
          </div>)}
          {!!lines.length && <div className="space-y-3">
            <label className="grid gap-1 text-sm">Discount code
              <input className={field} maxLength={50} value={discount} onChange={(event) => { setDiscount(event.target.value); setQuote(undefined); }} />
            </label>
            <button className={button} type="button" disabled={busy} onClick={() => void run(async () => setQuote(await request(amounts, "quote", cart)))}>Calculate total</button>
            {quote && <><Totals value={quote} /><form onSubmit={checkout} className="grid gap-3">
              <label className="grid gap-1 text-sm">Name <input className={field} name="name" autoComplete="name" required maxLength={150} /></label>
              <label className="grid gap-1 text-sm">Phone with country code <input className={field} type="tel" name="phone" placeholder="+250…" required autoComplete="tel" /></label>
              <label className="grid gap-1 text-sm">Email (optional) <input className={field} type="email" name="email" autoComplete="email" /></label>
              <label className="text-sm"><input type="checkbox" name="consent" /> Send me email order updates</label>
              {method === "delivery" && <label className="grid gap-1 text-sm">Delivery address <textarea className={field} name="address" required maxLength={400} /></label>}
              <label className="grid gap-1 text-sm">Order notes <textarea className={field} name="note" maxLength={500} /></label>
              <label className="text-sm"><input type="checkbox" name="confirmed" required /> I confirm this order and fulfillment selection</label>
              <button className={button} disabled={busy}>Place order</button>
            </form></>}
          </div>}
        </Panel>
        <Panel title="Track order">
          {order && <div role="status" className="space-y-2">
            <p className="font-semibold capitalize">{order.status.replaceAll("_", " ")}</p>
            <p className="break-all text-sm">Order {order.public_id}</p>
            {order.status === "confirmed" && order.estimated_ready_at && <p className="text-sm">Estimated ready time {new Date(order.estimated_ready_at).toLocaleString()}</p>}
            <ul className="text-sm">{order.items.map((item, index) => <li key={index}>{item.quantity} × {item.snapshot.name} · {item.snapshot.variant}</li>)}</ul>
            <Totals value={order} />
            {order.snapshot.fulfillment_instructions && <p className="text-sm">{order.snapshot.fulfillment_instructions}</p>}
          </div>}
          <form onSubmit={(event) => { event.preventDefault(); track("view"); }} className="grid gap-2">
            <label className="grid gap-1 text-sm">Order reference <input className={field} required value={reference} onChange={(event) => setReference(event.target.value)} /></label>
            <label className="grid gap-1 text-sm">Private tracking code <input className={field} autoComplete="off" type="password" required value={token} onChange={(event) => setToken(event.target.value)} /></label>
            <div className="flex flex-wrap gap-2">
              <button className={button} disabled={busy}>Check status</button>
              {token && <button className={field} type="button" onClick={() => void run(async () => { await navigator.clipboard.writeText(token); })}>Copy tracking code</button>}
              {order?.customer_may_cancel && reference === order.public_id && <button className={field} type="button" disabled={busy}
                onClick={() => { if (window.confirm("Cancel this order?")) track("cancel"); }}>Cancel order</button>}
            </div>
          </form>
        </Panel>
      </div>
    </div>
  </div>;
}

function ProductCard({ item, currency, available, add, image }: {
  item: Product; currency: Catalog["currency"]; available: boolean; image?: string; add: (value: Line) => void;
}) {
  const [variant, setVariant] = useState(item.variants[0]?.public_id ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(item.minimum_quantity);
  const choice = item.variants.find((entry) => entry.public_id === variant);
  const valid = item.modifiers.every((group) => {
    const count = group.options.filter((option) => selected.includes(option.public_id)).length;
    return count >= group.minimum_selections && count <= group.maximum_selections;
  });
  const options = item.modifiers.flatMap((group) => group.options).filter((option) => selected.includes(option.public_id));

  return <details className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
    <summary className="cursor-pointer font-semibold">{item.name}{choice && <span className="ml-2 text-sm font-normal">{minorPrice(choice.price_minor, currency)}</span>}</summary>
    <form className="mt-3 grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      if (choice && valid) add({ variant, quantity, modifiers: selected, title: [item.name, choice.name, ...options.map((entry) => entry.name)].join(" · ") });
    }}>
      {image && <Image src={image} alt={item.name} width={640} height={400} unoptimized
        className="max-h-64 w-full rounded-md object-cover" />}
      {(item.description || item.short_description) && <p>{item.description || item.short_description}</p>}
      <label className="grid gap-1 text-sm">Variant <select className={field} value={variant} onChange={(event) => setVariant(event.target.value)}>
        {item.variants.map((entry) => <option key={entry.public_id} value={entry.public_id}>
          {entry.name} · {minorPrice(entry.price_minor, currency)}
        </option>)}
      </select></label>
      {item.modifiers.map((group) => <fieldset className="grid gap-1" key={group.public_id}>
        <legend className="text-sm font-semibold">{group.name} ({group.minimum_selections}–{group.maximum_selections})</legend>
        {group.description && <p className="text-sm">{group.description}</p>}
        {group.options.map((option) => <label className="text-sm" key={option.public_id}>
          <input type="checkbox" checked={selected.includes(option.public_id)} onChange={(event) =>
            setSelected((prior) => event.target.checked ? [...prior, option.public_id] : prior.filter((id) => id !== option.public_id))} />
          {" "}{option.name} {option.price_minor > 0 && `+${minorPrice(option.price_minor, currency)}`}
        </label>)}
      </fieldset>)}
      <label className="grid gap-1 text-sm">Quantity <input className={`${field} w-24`} type="number" required min={item.minimum_quantity}
        max={item.maximum_quantity} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} /></label>
      <div><button className={button} disabled={!available || !choice || !valid}>{available ? "Add to cart" : "Unavailable at this branch"}</button></div>
    </form>
  </details>;
}

function Totals({ value }: { value: z.infer<typeof amounts> }) {
  const entries = [
    ["Subtotal", value.subtotal_minor], ["Discount", -value.discount_minor], ["Delivery", value.delivery_fee_minor], ["Total", value.total_minor],
  ] as const;
  return <dl className="grid gap-1 border-t border-slate-200 pt-2 text-sm">
    {entries.map(([label, amount]) => <div className="flex justify-between gap-2" key={label}>
      <dt>{label}</dt><dd>{minorPrice(amount, value.currency)}</dd>
    </div>)}
  </dl>;
}
