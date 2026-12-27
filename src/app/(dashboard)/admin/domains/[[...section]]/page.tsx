import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DomainAdminPortal } from "@/features/vizo-domains/admin/portal";
import { parseAdminPath } from "@/features/vizo-domains/admin/sections";

export const metadata: Metadata = {
  title: "Domain administration | Vizo",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ section?: string[] }> }) {
  if (process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED !== "true") notFound();
  const parsed = parseAdminPath((await params).section);
  if (!parsed) notFound();
  return <DomainAdminPortal {...parsed} />;
}
