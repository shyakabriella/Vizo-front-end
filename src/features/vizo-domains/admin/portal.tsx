"use client";

import Link from "next/link";

import { PageHeader } from "../shared/ui";
import { Extensions, Pricing, Providers } from "./commercial";
import { ApprovedPrices } from "./prices";
import { AdminAsset, AdminOrder } from "./details";
import { Customer, Customers, Orders, Overview, Portfolio } from "./lists";
import { PendingOrders } from "./pending-orders";
import { Audit, Notifications, Operations } from "./operations";
import { RegistrarDashboard } from "./registrar";
import type { AdminSection } from "./sections";
import { adminSections } from "./sections";

/** Presentation only. Every request is authorized again by the super_admin middleware on the server. */
export function DomainAdminPortal({ section, id }: { section: AdminSection; id?: string }) {
  return <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
    <PageHeader eyebrow="Administration" title="Vizo Domains" description="Domains, orders, pricing, providers and operations." />
    <nav aria-label="Domain administration" className="flex gap-1 overflow-x-auto border-b border-slate-200">{Object.entries(adminSections).map(([key, label]) => <Link key={key} href={key === "overview" ? "/admin/domains" : `/admin/domains/${key}`} aria-current={section === key ? "page" : undefined}
      className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium ${section === key ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</Link>)}</nav>
    {section === "overview" && <Overview />}
    {section === "portfolio" && (id ? <AdminAsset key={id} id={Number(id)} /> : <Portfolio />)}
    {section === "orders" && (id === "pending" ? <PendingOrders /> : id ? <AdminOrder key={id} id={id} /> : <Orders />)}
    {section === "customers" && (id ? <Customer key={id} id={Number(id)} /> : <Customers />)}
    {section === "registrar" && <RegistrarDashboard />}
    {section === "pricing" && <><ApprovedPrices /><Pricing /></>}
    {section === "extensions" && <Extensions />}
    {section === "providers" && <Providers />}
    {section === "operations" && <Operations />}
    {section === "notifications" && <Notifications />}
    {section === "audit" && <Audit />}
  </div>;
}
