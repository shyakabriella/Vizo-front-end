"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAuth } from "@/hooks/use-auth";
import { RecoveryBanner } from "./recovery-banner";

const links = [
  ["/dashboard/domains", "Find a domain"],
  ["/dashboard/domains/portfolio", "My domains"],
  ["/dashboard/domains/orders", "Orders"],
  ["/dashboard/domains/billing", "Billing"],
  ["/dashboard/domains/activity", "Activity and support"],
];

export function DomainsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  if (!user) return null;

  // Keyed by account: switching customers discards every quotation, form and result in memory.
  return <div key={user.id} className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
    <nav aria-label="Domains" className="flex gap-1 overflow-x-auto border-b border-slate-200">
      {links.map(([href, label]) => {
        const active = href === "/dashboard/domains" ? pathname === href
          : pathname.startsWith(href) || (href.endsWith("/portfolio") && pathname.startsWith("/dashboard/domains/manage"));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}
          className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium ${active ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</Link>;
      })}
    </nav>
    <RecoveryBanner user={user.id} />
    {children}
  </div>;
}
