import type { Metadata } from "next";

import { ContactsSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Owner and contacts | Vizo Domains" };

export default function Page() {
  return <ContactsSection />;
}
