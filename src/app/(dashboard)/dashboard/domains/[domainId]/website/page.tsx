import type { Metadata } from "next";

import { WebsiteSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Website | Vizo Domains" };

export default function Page() {
  return <WebsiteSection />;
}
