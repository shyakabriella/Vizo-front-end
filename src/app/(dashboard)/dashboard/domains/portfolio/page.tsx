import type { Metadata } from "next";

import { DomainPortfolio } from "@/features/vizo-domains/customer/portfolio";

export const metadata: Metadata = { title: "My domains | Vizo" };

export default function Page() {
  return <DomainPortfolio />;
}
