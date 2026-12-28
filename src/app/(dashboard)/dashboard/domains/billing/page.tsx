import type { Metadata } from "next";

import { DomainBilling } from "@/features/vizo-domains/customer/billing";

export const metadata: Metadata = { title: "Invoices | Vizo Domains" };

export default function Page() {
  return <DomainBilling />;
}
