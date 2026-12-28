import type { Metadata } from "next";

import { DnsSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "DNS records | Vizo Domains" };

export default function Page() {
  return <DnsSection />;
}
