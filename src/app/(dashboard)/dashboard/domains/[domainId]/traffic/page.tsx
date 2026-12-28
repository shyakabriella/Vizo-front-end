import type { Metadata } from "next";

import { TrafficSection } from "@/features/vizo-domains/customer/domain-sections";

export const metadata: Metadata = { title: "Traffic | Vizo Domains" };

export default function Page() {
  return <TrafficSection />;
}
