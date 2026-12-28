import type { Metadata } from "next";

import { DomainPayments } from "@/features/vizo-domains/customer/billing";

export const metadata: Metadata = { title: "Payments | Vizo Domains" };

export default function Page() {
  return <DomainPayments />;
}
