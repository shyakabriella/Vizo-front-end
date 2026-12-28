import type { Metadata } from "next";

import { SecuritySection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Security and SSL | Vizo Domains" };

export default function Page() {
  return <SecuritySection />;
}
