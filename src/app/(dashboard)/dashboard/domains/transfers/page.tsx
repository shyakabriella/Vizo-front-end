import type { Metadata } from "next";

import { DomainTransfers } from "@/features/vizo-domains/customer/transfers";

export const metadata: Metadata = { title: "Transfers | Vizo Domains" };

export default function Page() {
  return <DomainTransfers />;
}
