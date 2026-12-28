import type { Metadata } from "next";

import { CheckoutStart } from "@/features/vizo-domains/customer/checkout-start";

export const metadata: Metadata = { title: "Checkout | Vizo Domains" };

export default function Page() {
  return <CheckoutStart />;
}
