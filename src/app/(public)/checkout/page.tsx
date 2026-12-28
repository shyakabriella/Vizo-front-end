import type { Metadata } from "next";

import { DomainCheckoutSignIn } from "@/components/public/domain-checkout-sign-in";
import { approvedPrices } from "@/lib/domain-prices";

export const metadata: Metadata = { title: "Checkout | Vizo", robots: { index: false } };

/** Approved prices are read again at most once a minute. */
export const revalidate = 60;

export default async function CheckoutPage() {
  return <DomainCheckoutSignIn prices={await approvedPrices()} />;
}
