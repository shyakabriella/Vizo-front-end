import type { Metadata } from "next";

import { DomainSupport } from "@/features/vizo-domains/customer/support";

export const metadata: Metadata = { title: "Support | Vizo Domains" };

export default function Page() {
  return <DomainSupport />;
}
