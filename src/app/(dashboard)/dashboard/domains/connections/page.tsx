import type { Metadata } from "next";

import { DomainConnections } from "@/features/vizo-domains/customer/websites";
import { readFilters } from "@/features/vizo-domains/customer/portfolio-filters";

export const metadata: Metadata = { title: "Domain connections | Vizo Domains" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const initial = readFilters(await searchParams);
  return <DomainConnections key={JSON.stringify(initial)} initial={initial} />;
}
