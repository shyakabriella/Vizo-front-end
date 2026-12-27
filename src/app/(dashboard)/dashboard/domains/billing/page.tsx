import type { Metadata } from "next";

import { DomainBilling } from "@/features/vizo-domains/customer/billing";

export const metadata: Metadata = { title: "Domain billing | Vizo" };

export default function Page() {
  return <DomainBilling />;
}
