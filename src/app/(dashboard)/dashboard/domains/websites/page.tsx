import type { Metadata } from "next";

import { DomainWebsites } from "@/features/vizo-domains/customer/websites";

export const metadata: Metadata = { title: "My websites | Vizo Domains" };

export default function Page() {
  return <DomainWebsites />;
}
