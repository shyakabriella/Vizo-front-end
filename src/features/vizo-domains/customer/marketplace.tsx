"use client";

import { rwf, useCart } from "@/lib/domain-cart";
import { PageHeader } from "../shared/ui";
import { totals } from "./cart-lines";
import { CartPanel } from "./cart-panel";
import { DomainFinder } from "./domain-finder";
import { type Offers, useOffers } from "./use-offers";

export function DomainMarketplace({ initial = null }: { initial?: string | null }) {
  const offers = useOffers();

  return <div className="space-y-6">
    <PageHeader title="Search and buy" description="Find a free name, compare the first-year and renewal price, then register it. You do not need a business on Vizo." />
    <CartShortcut offers={offers} />
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <DomainFinder initial={initial} offers={offers} />
      <aside aria-label="Shopping cart" className="xl:sticky xl:top-[88px] xl:max-h-[calc(100vh-104px)] xl:overflow-y-auto"><CartPanel offers={offers} /></aside>
    </div>
  </div>;
}

/** On small screens the cart is below the results, so its content is one tap away. */
function CartShortcut({ offers }: { offers: Offers }) {
  const names = useCart();
  if (!names.length) return null;
  const { count, first } = totals(names.map((name) => offers.line(name)));
  return <a href="#cart" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-800 xl:hidden">
    <span>{names.length === 1 ? "1 name in your cart" : `${names.length} names in your cart`}{count > 0 && `, ${rwf(first)}`}</span><span>View cart</span></a>;
}
