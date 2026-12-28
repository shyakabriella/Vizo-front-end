import type { Metadata } from "next";

import { ActivitySection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Activity | Vizo Domains" };

export default function Page() {
  return <ActivitySection />;
}
