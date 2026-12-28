import type { Metadata } from "next";

import { NameserversSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Nameservers | Vizo Domains" };

export default function Page() {
  return <NameserversSection />;
}
