import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { DomainWorkspace } from "@/features/vizo-domains/customer/domain-workspace";

export default async function DomainLayout({ children, params }: { children: ReactNode; params: Promise<{ domainId: string }> }) {
  const { domainId } = await params;
  if (!/^[1-9]\d{0,14}$/.test(domainId)) notFound();
  // Keyed by domain: forms and results never carry over to another domain.
  return <DomainWorkspace key={domainId} asset={Number(domainId)}>{children}</DomainWorkspace>;
}
