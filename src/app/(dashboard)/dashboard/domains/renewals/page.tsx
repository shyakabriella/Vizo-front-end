import type { Metadata } from "next";

import { DomainRenewals } from "@/features/vizo-domains/customer/renewals";

export const metadata: Metadata = { title: "Renewals | Vizo Domains" };

export default function Page() {
  return <DomainRenewals />;
}
