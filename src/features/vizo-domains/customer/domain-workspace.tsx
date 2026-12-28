"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useContext, useEffect } from "react";
import { z } from "zod";

import { businessSchema, capabilitySchema, type Capabilities } from "../shared/schemas";
import { Badge, Notice, PageHeader, QueryState, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { publishDomain } from "./open-domain";
import { allowedSections, domainSections, openDomain, sectionPath } from "./workspace-nav";

const nullable = z.string().nullable();
const detailSchema = z.object({
  delegated: z.boolean().optional(), controls: z.array(z.string()).optional(), actions: z.array(z.string()).optional(), connection: z.string().optional(), business: businessSchema.nullable().optional(),
  holder: z.object({ name: z.string(), company: nullable }).optional(), lock: z.boolean().nullable().optional(), privacy: nullable.optional(),
  domain: z.object({ id: z.number(), name: z.string(), lifecycle: z.string(), expires_at: nullable, order_id: z.string().optional(), registered_at: z.string().optional(), dns: z.string().optional(), ssl: z.string().optional(), certificate_expiry: nullable.optional(), checked_at: nullable.optional(), sync_error: nullable.optional(), nameserver_mode: z.string().optional(), transfer_out_at: nullable.optional(), registrar_state: z.record(z.string(), z.unknown()).nullable().optional() }),
});
const grantRow = z.object({ asset_id: z.number(), rights: z.array(z.string()) });

export type DomainView = {
  asset: number; detail: z.infer<typeof detailSchema>; capabilities: Capabilities; delegated: boolean; rights: string[]; active: boolean;
  /** Settings that the registrar of this domain lets the owner change here. */
  controls: string[];
  /** A Vizo website uses this domain or is being connected to it. */
  linked: boolean; connection: string; reload: () => void;
};

const Current = createContext<DomainView | null>(null);

export function useDomain(): DomainView {
  const value = useContext(Current);
  if (!value) throw new Error("useDomain must be used inside DomainWorkspace.");
  return value;
}

/** Loads one domain once and keeps it while the customer moves between its sections. */
export function DomainWorkspace({ asset, children }: { asset: number; children: ReactNode }) {
  const pathname = usePathname();
  const query = useDomainQuery("get_api_my_domains_asset", detailSchema, { path: { asset } });
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const delegated = query.data?.delegated === true;
  const shared = useDomainQuery("get_api_my_domains_shared", z.array(grantRow), {}, { enabled: delegated });
  const detail = query.data;
  const name = detail?.domain.name;
  const rights = shared.data?.find((item) => item.asset_id === asset)?.rights ?? [];
  const allowed = allowedSections(delegated, rights);
  const allowedKey = allowed.join();

  useEffect(() => {
    if (name) publishDomain({ id: asset, name, sections: allowedKey.split(",") as typeof allowed });
    return () => publishDomain(null);
  }, [allowedKey, asset, name]);

  if (!detail || !capabilities.data) return <div className="space-y-6"><PageHeader title="Domain" />{query.status === 404 ? <Notice tone="warning">This domain is not in your account. <TextLink href="/dashboard/domains/portfolio">View my domains</TextLink></Notice>
    : <><QueryState query={query}>{null}</QueryState>{detail && <QueryState query={capabilities}>{null}</QueryState>}</>}</div>;

  const { domain } = detail;
  const section = openDomain(pathname)?.section ?? "";
  const connection = detail.connection ?? "none";
  const value: DomainView = { asset, detail, capabilities: capabilities.data, delegated, rights, controls: detail.controls ?? [], active: domain.lifecycle === "active", connection, linked: Boolean(detail.business) && !["none", "disconnected"].includes(connection), reload: query.reload };
  const title = domainSections.find((item) => item.key === section)!.label;

  return <Current.Provider value={value}><div className="space-y-6">
    <PageHeader title={section ? title : domain.name} eyebrow={section ? domain.name : "Vizo Domains"} description={delegated ? "Shared with you by the domain owner." : undefined}><Badge value={domain.lifecycle} /></PageHeader>
    <nav aria-label="Domain sections" className="-mx-5 flex gap-1 overflow-x-auto border-b border-slate-200 px-5 lg:hidden">{domainSections.filter((item) => allowed.includes(item.key)).map((item) =>
      <Link key={item.key} href={sectionPath(asset, item.key)} aria-current={item.key === section ? "page" : undefined} className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium ${item.key === section ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600"}`}>{item.label}</Link>)}</nav>
    {query.error && <Notice tone="danger">{query.error} <button type="button" className="font-semibold underline" onClick={query.reload}>Try again</button></Notice>}
    {domain.sync_error && <Notice tone="warning">Vizo could not refresh every provider status. Some information may be out of date.</Notice>}
    {allowed.includes(section) ? children : delegated && shared.loading ? <p role="status" className="text-sm text-slate-600">Loading…</p> : <Notice tone="warning">The domain owner has not shared this section with you.</Notice>}
  </div></Current.Provider>;
}
