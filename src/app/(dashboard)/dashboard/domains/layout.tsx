import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { DomainsShell } from "@/features/vizo-domains/customer/domains-shell";

export const metadata: Metadata = {
  title: "Vizo Domains",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DomainsLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (
    process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED !== "true"
  ) {
    notFound();
  }

  return <DomainsShell>{children}</DomainsShell>;
}
