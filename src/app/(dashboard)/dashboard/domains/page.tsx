import type { Metadata } from "next";

import { DomainMarketplace } from "@/features/vizo-domains/customer/marketplace";
import { purchasePath, safeReturnPath } from "@/features/vizo-domains/shared/purchase";

export const metadata: Metadata = {
  title: "Domains",
  description: "Find and manage your domains.",
  robots: { index: false, follow: false },
};

export default async function DomainsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { name } = await searchParams;
  // The same strict check as the sign-in return path. An invalid name simply opens an empty search.
  const path = typeof name === "string" ? safeReturnPath(purchasePath(name)) : null;
  const initial = path?.includes("?") ? decodeURIComponent(path.split("name=")[1]) : null;

  return <DomainMarketplace key={initial} initial={initial} />;
}
