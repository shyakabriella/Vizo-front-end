import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DomainDetail } from "@/features/vizo-domains/customer/domain-detail";

export const metadata: Metadata = { title: "Manage domain | Vizo" };

export default async function Page({ params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  if (!/^[1-9]\d{0,15}$/.test(asset)) notFound();
  return <DomainDetail key={asset} asset={Number(asset)} />;
}
