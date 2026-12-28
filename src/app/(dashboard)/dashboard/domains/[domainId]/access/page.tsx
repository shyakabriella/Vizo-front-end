import type { Metadata } from "next";

import { AccessSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Shared access | Vizo Domains" };

export default function Page() {
  return <AccessSection />;
}
