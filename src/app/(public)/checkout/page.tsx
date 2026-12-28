import type { Metadata } from "next";

import { DomainCheckoutSignIn } from "@/components/public/domain-checkout-sign-in";
import { sellingPrices } from "@/lib/domain-prices";

export const metadata: Metadata = { title: "Checkout | Vizo", robots: { index: false } };

export default function CheckoutPage() {
  return <DomainCheckoutSignIn prices={sellingPrices()} />;
}
