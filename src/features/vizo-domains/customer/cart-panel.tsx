"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";

import { removeFromCart, rwf, useCart } from "@/lib/domain-cart";
import { dashboardCheckout, dashboardSearch } from "../shared/purchase";
import { Notice, Panel, styles, TextLink } from "../shared/ui";
import { type Line, totals } from "./cart-lines";
import { askVizo } from "./domain-finder";
import { type Offers, useCartCheck } from "./use-offers";

export const lineProblem: Partial<Record<Line["state"], string>> = {
  checking: "Checking again…", no_price: "Price not available yet", not_sold: "Not sold online by Vizo yet", premium: "Premium name, not sold by Vizo", taken: "No longer available. Please remove it.", unknown: "Could not check this name now",
};

export function CartTotals({ lines }: { lines: Line[] }) {
  const { count, first, renewal } = totals(lines);
  const waiting = lines.length - count;
  const checking = lines.some((line) => line.state === "checking");
  const row = "flex justify-between gap-3";
  return <div className="space-y-3 border-t border-slate-200 pt-4 text-sm">
    <dl className="space-y-2 text-slate-700">
      <div className={row}><dt>Subtotal ({count} of {lines.length})</dt><dd>{count ? rwf(first) : "Not available"}</dd></div>
      <div className={row}><dt>Tax</dt><dd>Included</dd></div>
      <div className={row}><dt>Extra charges</dt><dd>None</dd></div>
      <div className={`${row} border-t border-slate-200 pt-3 text-base font-semibold text-slate-900`}><dt>Total to pay</dt><dd data-testid="cart-total">{count ? rwf(first) : checking ? "Checking…" : "Not available yet"}</dd></div>
      {count > 0 && <div className={`${row} text-xs text-slate-600`}><dt>Then each year, at today&apos;s renewal prices</dt><dd>{rwf(renewal)}</dd></div>}
    </dl>
    {waiting > 0 && !checking && <p className="text-xs text-slate-600">{waiting === 1 ? "1 name is" : `${waiting} names are`} not in the total. See the note next to the name.</p>}
  </div>;
}

/** Only names are saved on the device. Every price and every answer here was just read from Vizo. */
export function CartPanel({ offers }: { offers: Offers }) {
  const names = useCart();
  useCartCheck(names, offers);
  const lines = names.map((name) => offers.line(name));
  const closed = offers.abilities?.order === false;

  return <div id="cart" className="scroll-mt-28"><Panel title={`Your cart (${names.length})`}>
    {names.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">Your cart is empty. Search for a name and choose “Add to cart”.</p>
      : <ul className="divide-y divide-slate-100">{lines.map((line) => <li key={line.name} className="flex items-start justify-between gap-3 py-3 first:pt-0">
        <div className="min-w-0 text-sm"><p className="break-all font-semibold text-slate-900">{line.name}</p>
          <p className="text-slate-600">Registration for 1 year</p>
          {line.state === "ready" && line.price ? <><p className="font-semibold text-slate-900">{rwf(line.price.first)}</p><p className="text-xs text-slate-600">{line.price.renewal === null ? "Renewal price not available" : `Renewal: ${rwf(line.price.renewal)} a year`}</p></>
            : <p className={line.state === "taken" ? "font-semibold text-red-700" : "text-slate-600"}>{lineProblem[line.state]}</p>}</div>
        <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700" aria-label={`Remove ${line.name} from cart`} onClick={() => removeFromCart(line.name)}><Trash2 aria-hidden size={18} /></button>
      </li>)}</ul>}
    {names.length > 0 && <CartTotals lines={lines} />}
    {closed && <Notice tone="warning"><p className="font-semibold">Checkout is not open yet</p><p className="mt-1">You can search and keep names in your cart. Nothing is charged, and a name in the cart is not reserved.</p></Notice>}
    {offers.priceError && <Notice tone="warning">Prices could not be loaded. <button type="button" className="font-semibold underline" onClick={offers.reloadPrices}>Try again</button></Notice>}
    {names.length > 0 && <div className="grid gap-2">
      <Link href={dashboardCheckout} className={closed ? styles.secondary : styles.primary}>{closed ? "Review my cart" : "Continue to checkout"}</Link>
      <Link href={`${dashboardSearch}#domain-search`} className={styles.secondary} onClick={(event) => { const box = document.getElementById("domain-search"); if (box) { event.preventDefault(); box.scrollIntoView({ block: "center" }); box.focus({ preventScroll: true }); } }}>Continue searching</Link>
    </div>}
    <Assistance names={names} />
  </Panel></div>;
}

/** Help from a person. It is an extra, never the only way forward. */
export function Assistance({ names }: { names: readonly string[] }) {
  return <p className="text-xs text-slate-600">Need help? <a className="font-semibold text-indigo-700 hover:underline" href={askVizo(names.length ? `Hello Vizo, I need help with these domains: ${names.join(", ")}.` : "Hello Vizo, I need help to choose a domain.")} target="_blank" rel="noopener noreferrer">Chat with Vizo on WhatsApp</a> or <TextLink href="/dashboard/domains/support">contact support</TextLink>.</p>;
}
