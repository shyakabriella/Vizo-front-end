"use client";

import Link from "next/link";
import { useState } from "react";

import { removeFromCart, rwf, useCart } from "@/lib/domain-cart";
import { dashboardSearch } from "../shared/purchase";
import { Badge, Notice, PageHeader, Panel, styles, TextLink } from "../shared/ui";
import { Assistance, CartTotals, lineProblem } from "./cart-panel";
import { endingOf } from "./cart-lines";
import { DomainQuotation } from "./domain-quotation";
import { useCartCheck, useOffers } from "./use-offers";

/** Checks the whole cart again, then makes one order for one domain at a time. */
export function CheckoutStart() {
  const offers = useOffers();
  const names = useCart();
  const [picked, setPicked] = useState<string | null>(null);
  // The quotation stays open while its name leaves the cart, because that happens when the order is made.
  const [closedName, setClosedName] = useState<string | null>(null);
  useCartCheck(names, offers);

  const lines = names.map((name) => offers.line(name));
  const ready = lines.filter((line) => line.state === "ready");
  const checking = !offers.settled || lines.some((line) => line.state === "checking");
  const open = offers.abilities?.order;
  // With a single name there is nothing to choose.
  const only = names.length === 1 && ready.length === 1 && closedName !== ready[0].name ? ready[0].name : null;
  // Kept as the choice: the name leaves the cart when its order is made, and the page must not jump before the order opens.
  if (only && picked === null && open !== false && offers.settled) setPicked(only);
  const current = open === false || !offers.settled ? null : picked;
  const rule = current ? offers.extensions?.find((item) => item.extension === endingOf(current)) ?? null : null;

  return <div className="space-y-6">
    <PageHeader title="Checkout" description="We check every name and price again before you order."><Link href={dashboardSearch} className={styles.secondary}>Continue searching</Link></PageHeader>
    <Steps at={current ? 1 : 0} />

    {names.length === 0 && !current ? <Panel title="Your cart is empty"><p className="text-sm text-slate-600">Add a name first. Orders that you already made are under <TextLink href="/dashboard/domains/orders">Domain orders</TextLink>.</p><div><Link href={dashboardSearch} className={styles.primary}>Search for a domain</Link></div></Panel> : <>
      {open === false && <Notice tone="warning"><p className="font-semibold">Checkout is not open yet</p>
        <p className="mt-1">You cannot order or pay today, and nothing is charged. Your cart stays saved on this device. Names in the cart are not reserved, so somebody else can still register them.</p></Notice>}

      {names.length > 0 && <Panel title="Your cart" description={names.length > 1 ? "Each domain gets its own order and its own payment. Start with one, then come back for the next." : undefined}>
        <ul className="divide-y divide-slate-100">{lines.map((line) => <li key={line.name} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0">
          <div className="min-w-0 text-sm"><p className="break-all text-base font-semibold text-slate-900">{line.name}</p>
            {line.state === "ready" && line.price ? <p className="text-slate-600">1 year: <strong className="text-slate-900">{rwf(line.price.first)}</strong>{line.price.renewal !== null && `. Renewal: ${rwf(line.price.renewal)} a year`}</p>
              : <p className={line.state === "taken" ? "font-semibold text-red-700" : "text-slate-600"}>{lineProblem[line.state]}</p>}</div>
          <div className="flex flex-wrap items-center gap-2">
            {line.state === "ready" && <Badge label="Available" tone="success" />}
            {line.name === current ? <span className="px-2 text-sm font-semibold text-indigo-700">Selected below</span>
              : line.state === "ready" && open !== false && <button type="button" className={styles.primary} aria-label={`Order ${line.name}`} onClick={() => setPicked(line.name)}>Order this domain</button>}
            <button type="button" className={styles.secondary} aria-label={`Remove ${line.name} from cart`} onClick={() => { removeFromCart(line.name); if (picked === line.name) setPicked(null); }}>Remove</button>
          </div></li>)}</ul>
        <CartTotals lines={lines} />
        {!checking && ready.length === 0 && <Notice>{lines.some((line) => line.state === "taken") ? "These names cannot be ordered. Remove them and search for another name." : "Nothing in your cart can be ordered right now. You can keep the names here or search for another one."}</Notice>}
        <Assistance names={names} />
      </Panel>}

      {current && <DomainQuotation key={current} name={current} extension={rule} auto onClose={() => { setPicked(null); setClosedName(current); }} />}
      {!current && <Prepare />}
    </>}
  </div>;
}

function Steps({ at }: { at: number }) {
  return <ol aria-label="Checkout steps" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">{["Check your cart", "Price, owner and terms", "Pay", "Registration"].map((step, index) =>
    <li key={step} aria-current={index === at ? "step" : undefined} className={`flex items-center gap-2 ${index === at ? "font-semibold text-slate-900" : "text-slate-600"}`}>
      <span aria-hidden className={`grid size-7 place-items-center rounded-full text-xs font-bold ${index === at ? "bg-indigo-600 text-white" : index < at ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>{index + 1}</span>{step}</li>)}</ol>;
}

function Prepare() {
  return <Panel title="What you need to order" description="It takes about five minutes.">
    <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
      <li>The name, email, phone number and address of the person or company that will own the domain.</li>
      <li>A phone with Mobile Money to pay. You confirm the payment yourself.</li>
      <li>You do not need a business on Vizo. If you have one with a Vizo website, you can connect the domain to it.</li>
    </ul>
  </Panel>;
}
