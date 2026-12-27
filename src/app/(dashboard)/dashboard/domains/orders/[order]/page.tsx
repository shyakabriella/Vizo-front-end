import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DomainOrder } from "@/features/vizo-domains/customer/order-detail";

export const metadata: Metadata = { title: "Domain order | Vizo" };

export default async function Page({ params }: { params: Promise<{ order: string }> }) {
  const { order } = await params;
  if (!/^[0-9a-f-]{36}$/.test(order)) notFound();
  return <DomainOrder key={order} id={order} />;
}
