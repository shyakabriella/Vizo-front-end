import type { Metadata } from "next";

import { OverviewSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Domain overview | Vizo Domains" };

export default function Page() {
  return <OverviewSection />;
}
