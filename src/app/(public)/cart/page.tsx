import type { Metadata } from "next";

import { DomainCart } from "@/components/public/domain-cart";
import { sellingPrices } from "@/lib/domain-prices";

export const metadata: Metadata = { title: "Your cart | Vizo", robots: { index: false } };

export default function CartPage() {
  return <DomainCart prices={sellingPrices()} />;
}
