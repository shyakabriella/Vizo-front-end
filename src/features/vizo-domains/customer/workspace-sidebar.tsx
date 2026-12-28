"use client";

import { Activity, ArrowLeft, ArrowLeftRight, BarChart3, Bell, Building2, CornerUpRight, CreditCard, FileCheck2, Globe2, IdCard, LayoutDashboard, LifeBuoy, Link2, ListTree, PanelsTopLeft, ReceiptText, RefreshCw, SearchCheck, Server, ShieldCheck, UserRound, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { useOpenDomain } from "./open-domain";
import { domainGroups, isActive, openDomain, workspaceBase, workspaceGroups, type NavGroup } from "./workspace-nav";

const icons: Record<string, LucideIcon> = {
  overview: LayoutDashboard, globe: Globe2, search: SearchCheck, transfer: ArrowLeftRight, orders: FileCheck2, website: PanelsTopLeft, link: Link2, invoice: ReceiptText, payment: CreditCard, renewal: RefreshCw,
  bell: Bell, activity: Activity, shield: ShieldCheck, support: LifeBuoy, dns: ListTree, server: Server, redirect: CornerUpRight, people: Users, contact: IdCard, traffic: BarChart3, profile: UserRound, business: Building2,
};

// Business tools appear once a domain customer creates or joins a business.
const customerAccount: NavGroup["items"] = [
  { href: "/dashboard/profile", label: "My profile", icon: "profile" },
  { href: "/dashboard/businesses/create", label: "Add a business", icon: "business" },
];
// Lower rows on short laptop screens, so Billing, Security and Support stay in view.
const row = "min-h-10 lg:min-h-8 lg:[@media(max-height:850px)]:min-h-[26px]";

const back = "flex min-h-10 items-center gap-2 lg:min-h-8 rounded-lg px-3 text-[13px] font-semibold text-slate-600 hover:bg-slate-100/70 hover:text-slate-900";

/** The workspace menu, or the sections of one domain while it is open. */
export function WorkspaceSidebar({ pathname, domainCustomer, onNavigate }: { pathname: string; domainCustomer: boolean; onNavigate: () => void }) {
  const published = useOpenDomain();
  const open = openDomain(pathname);
  const domain = open && published?.id === open.asset ? published : null;
  const groups = domain ? domainGroups(domain.id, domain.sections) : workspaceGroups.map((group) => domainCustomer && group.label === "Account" ? { ...group, items: [...group.items, ...customerAccount] } : group);
  const [exit, exitLabel] = domainCustomer ? ["/", "Vizomap home"] : ["/dashboard", "Main dashboard"];

  return <>
    <div className="mb-3 border-b border-slate-200 pb-2">
      <Link href={exit} onClick={onNavigate} className={back}><ArrowLeft aria-hidden size={16} />{exitLabel}</Link>
      {domain && <>
        <Link href={`${workspaceBase}/portfolio`} onClick={onNavigate} className={back}><ArrowLeft aria-hidden size={16} />All domains</Link>
        <p className="mt-2 break-all px-3 text-sm font-semibold text-slate-900">{domain.name}</p>
      </>}
    </div>
    {groups.map((group) => <div key={group.label} className="mb-3 last:mb-0 lg:[@media(max-height:850px)]:mb-2">
      <p className="px-3 pb-1 text-xs font-semibold text-slate-500">{group.label}</p>
      <ul className="space-y-px">{group.items.map((item) => {
        const Icon = icons[item.icon] ?? Globe2;
        const active = domain ? pathname === item.href : isActive(item.href, pathname);
        return <li key={item.href}><Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={`flex ${row} items-center gap-3 rounded-lg px-3 text-[13px] font-semibold transition-colors ${active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"}`}>
          <Icon aria-hidden size={17} strokeWidth={1.7} className={active ? "text-indigo-600" : "text-slate-400"} />{item.label}</Link></li>;
      })}</ul>
    </div>)}
  </>;
}
