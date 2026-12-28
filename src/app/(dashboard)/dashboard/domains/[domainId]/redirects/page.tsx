import type { Metadata } from "next";

import { RedirectsSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Redirects | Vizo Domains" };

export default function Page() {
  return <RedirectsSection />;
}
