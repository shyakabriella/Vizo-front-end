import type { Metadata } from "next";

import { DomainCart } from "@/components/public/domain-cart";
import { approvedPrices } from "@/lib/domain-prices";

export const metadata: Metadata = { title: "Your cart | Vizo", robots: { index: false } };

/** Approved prices are read again at most once a minute. */
export const revalidate = 60;

export default async function CartPage() {
  return <DomainCart prices={await approvedPrices()} />;
}
