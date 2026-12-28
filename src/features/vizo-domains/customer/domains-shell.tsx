"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAuth } from "@/hooks/use-auth";
import { useOpenDomain } from "./open-domain";
import { RecoveryBanner } from "./recovery-banner";
import { breadcrumbs, openDomain } from "./workspace-nav";

function Breadcrumbs({ pathname }: { pathname: string }) {
  const published = useOpenDomain();
  const open = openDomain(pathname);
  const crumbs = breadcrumbs(pathname, open && published?.id === open.asset ? published.name : null);
  if (!crumbs.length) return null;
  return <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
    {crumbs.map((crumb, index) => <li key={crumb.label} className="flex min-w-0 items-center gap-2">
      {index > 0 && <span aria-hidden className="text-slate-400">/</span>}
      {crumb.href ? <Link href={crumb.href} className="break-all underline-offset-2 hover:text-slate-900 hover:underline">{crumb.label}</Link> : <span aria-current="page" className="break-all text-slate-900">{crumb.label}</span>}
    </li>)}
  </ol></nav>;
}

export function DomainsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  if (!user) return null;

  // Keyed by account: switching customers discards every quotation, form and result in memory.
  return <div key={user.id} className="mx-auto max-w-6xl space-y-6">
    <Breadcrumbs pathname={pathname} />
    <RecoveryBanner user={user.id} />
    {children}
  </div>;
}
