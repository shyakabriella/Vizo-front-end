import type { Metadata } from "next";

import { DomainPortfolio } from "@/features/vizo-domains/customer/portfolio";
import { readFilters } from "@/features/vizo-domains/customer/portfolio-filters";

export const metadata: Metadata = { title: "My domains | Vizo Domains" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const initial = readFilters(await searchParams);
  return <DomainPortfolio key={JSON.stringify(initial)} initial={initial} />;
}
