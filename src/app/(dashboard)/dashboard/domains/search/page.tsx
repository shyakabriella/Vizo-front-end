import type { Metadata } from "next";

import { DomainMarketplace } from "@/features/vizo-domains/customer/marketplace";
import { normalizeSearch } from "@/features/vizo-domains/customer/search";

export const metadata: Metadata = { title: "Search and buy | Vizo Domains" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { name } = await searchParams;
  // The same strict check as the sign-in return path. An invalid name simply opens an empty search.
  const initial = typeof name === "string" ? normalizeSearch(name) : null;
  return <DomainMarketplace key={initial} initial={initial} />;
}
