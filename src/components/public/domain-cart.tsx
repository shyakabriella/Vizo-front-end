"use client";

import { Globe, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { customerDashboard, domainsEnabled } from "@/features/vizo-domains/shared/purchase";
import { useAuth } from "@/hooks/use-auth";
import { removeFromCart, usd, useCart } from "@/lib/domain-cart";
import { type DomainResult, type DomainStatus, splitDomain } from "@/lib/domain-names";
import type { DomainPrice } from "@/lib/domain-prices";

const primary = "inline-flex h-12 w-full items-center justify-center rounded-lg bg-teal-700 px-6 text-base font-semibold text-white transition hover:bg-teal-800";

const still = () => () => {};

export function DomainCart({ prices }: { prices: Record<string, DomainPrice> }) {
  const names = useCart();
  const { user } = useAuth();
  const [found, setFound] = useState<Record<string, DomainStatus>>({});
  const [checkout, setCheckout] = useState(false);
  const returned = useSyncExternalStore(still, () => window.location.search === "?checkout=1", () => false);
  const labels = [...new Set(names.map((name) => splitDomain(name).label))].sort().join(" ");

  // Names can be sold while they wait in the cart, so every visit checks them again.
  useEffect(() => {
    if (!labels) return;
    const controller = new AbortController();
    for (const label of labels.split(" ")) {
      fetch(`/api/domain-check?name=${encodeURIComponent(label)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { results: [] }))
        .then((body: { results: DomainResult[] }) => setFound((previous) => ({ ...previous, ...Object.fromEntries(body.results.map((item) => [item.name, item.status])) })))
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [labels]);

  const items = names.flatMap((name) => {
    const price = prices[name.slice(name.indexOf(".") + 1)];
    return price ? [{ name, price, taken: found[name] === "taken" }] : [];
  });
  const ready = items.filter((item) => !item.taken);
  const total = ready.reduce((sum, item) => sum + item.price.first, 0);
  const message = `Hello Vizo, I would like to buy: ${ready.map((item) => `${item.name} (${usd(item.price.first)})`).join(", ")}. Total: ${usd(total)}.`;

  return (
    <main className="min-h-[70vh] bg-[#f6f8fb] px-5 pb-20 pt-32 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Your cart</h1>
        {items.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-lg font-semibold text-slate-950">Your cart is empty</p>
            <p className="mt-2 text-slate-600">Search for a name and add it here.</p>
            <Link href="/#find-a-domain" className={`${primary} mt-6 sm:w-auto`}>Find a domain</Link>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {items.map(({ name, price, taken }) => (
                  <li key={name} className="flex flex-wrap items-center gap-4 p-5">
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><Globe className="size-5" /></span>
                    <div className="min-w-0 flex-1 basis-40">
                      <h2 className="break-all text-lg font-bold text-slate-950">{name}</h2>
                      <p className={`mt-0.5 text-sm ${taken ? "font-semibold text-red-700" : "text-slate-600"}`}>{taken ? "No longer available. Please remove it." : `Registration for 1 year. Renews at ${usd(price.renewal)} a year.`}</p>
                    </div>
                    <p className={`text-lg font-bold ${taken ? "text-slate-500 line-through" : "text-slate-950"}`}>{usd(price.first)}</p>
                    <button type="button" onClick={() => removeFromCart(name)} aria-label={`Remove ${name}`} className="grid size-10 place-items-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-700"><Trash2 aria-hidden="true" className="size-5" /></button>
                  </li>
                ))}
              </ul>
              <Link href="/#find-a-domain" className="mt-5 inline-block text-sm font-semibold text-teal-800 underline underline-offset-4">Add another domain</Link>
            </div>

            <section aria-labelledby="cart-summary" className="rounded-xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5">
              <h2 id="cart-summary" className="text-lg font-bold text-slate-950">Summary</h2>
              <dl className="mt-4 space-y-2 text-sm text-slate-700">
                <div className="flex justify-between"><dt>Domains</dt><dd>{ready.length}</dd></div>
                <div className="flex items-baseline justify-between border-t border-slate-200 pt-4 text-slate-950"><dt className="font-semibold">Estimated total</dt><dd className="text-2xl font-bold">{usd(total)}</dd></div>
              </dl>
              <p className="mt-2 text-xs leading-5 text-slate-600">The final price and any tax are confirmed before you pay. A name in the cart is not reserved.</p>

              {ready.length === 0 ? null : domainsEnabled ? (
                <Link href={user ? customerDashboard : "/checkout"} className={`${primary} mt-5`}>Checkout</Link>
              ) : !user ? (
                <Link href="/checkout" className={`${primary} mt-5`}>Checkout</Link>
              ) : !checkout && !returned ? (
                <button type="button" onClick={() => setCheckout(true)} className={`${primary} mt-5`}>Checkout</button>
              ) : (
                <div className="mt-5 rounded-lg bg-amber-50 p-4 text-sm leading-6 text-amber-950" role="status">
                  <p className="font-semibold">Online payment is opening soon</p>
                  <p className="mt-1">You are signed in as <strong className="break-all">{user.email}</strong>. Your cart is saved on this device. Nothing has been charged. To buy today, send your cart to our team.</p>
                  <a href={`https://wa.me/250782667888?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={`${primary} mt-4`}>Send cart on WhatsApp</a>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
