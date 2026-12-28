import type { Metadata } from "next";

import { RenewalSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Renewal | Vizo Domains" };

export default function Page() {
  return <RenewalSection />;
}
