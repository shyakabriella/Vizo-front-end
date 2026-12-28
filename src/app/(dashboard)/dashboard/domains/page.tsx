import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DomainOverviewPage } from "@/features/vizo-domains/customer/overview";
import { customerDashboard, purchasePath, safeReturnPath } from "@/features/vizo-domains/shared/purchase";

export const metadata: Metadata = { title: "Overview | Vizo Domains" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { name } = await searchParams;
  // Older links carried the chosen name on this address.
  const target = typeof name === "string" ? safeReturnPath(purchasePath(name)) : null;
  if (target && target !== customerDashboard) redirect(target);
  return <DomainOverviewPage />;
}
