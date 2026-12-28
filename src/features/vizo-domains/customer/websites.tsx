"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { businessSchema, portfolioRow } from "../shared/schemas";
import { connectionState } from "../shared/status";
import { Badge, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { filterQuery, type PortfolioFilters } from "./portfolio-filters";
import { sectionPath } from "./workspace-nav";

/** A website belongs to a business. Someone without one can still buy and use domains. */
export function DomainWebsites() {
  const [page, setPage] = useState(1);
  const sites = useDomainQuery("get_api_my_domains_eligible_businesses", z.array(businessSchema), { query: { page } });
  const router = useRouter();
  const { selectBusiness } = useBusinessWorkspace();
  const open = (id: string) => { selectBusiness(id); router.push("/dashboard/website"); };
  return <div className="space-y-6">
    <PageHeader title="My websites" description="Vizo websites that can use one of your domains. A website is optional." />
    <Panel title="Vizo websites"><QueryState query={sites} empty={<><p>You have no Vizo website. Your domains work without one, and you can point them to any hosting company.</p><p className="mt-3"><Link href="/dashboard/businesses/create" className={styles.secondary}>Create a business and website</Link></p></>}>
      <RowList caption="Vizo websites" rows={sites.data ?? []} rowKey={(row) => row.id} columns={[
        { label: "Business", cell: (row) => <span className="font-semibold">{row.name}</span> },
        { label: "Website", cell: (row) => <button type="button" className="font-semibold text-indigo-700 hover:underline" aria-label={`Open website settings for ${row.name}`} onClick={() => open(row.public_id)}>Open website settings</button> },
      ]} /><Pager pagination={sites.pagination} disabled={sites.loading} onPage={setPage} /></QueryState></Panel>
    <Panel title="Connect a domain" description="Choose the domain first, then the website."><Link href="/dashboard/domains/connections" className={styles.secondary}>Open domain connections</Link></Panel>
  </div>;
}

const views = [["", "All domains"], ["connected", "Connected"], ["pending", "Connecting"], ["none", "No website"]];

export function DomainConnections({ initial }: { initial: PortfolioFilters }) {
  const [website, setWebsite] = useState(initial.website);
  const [page, setPage] = useState(1);
  const domains = useDomainQuery("get_api_my_domains", z.array(portfolioRow), { query: { page, ...filterQuery({ status: "", expiry: "", website }) } });
  return <div className="space-y-6">
    <PageHeader title="Domain connections" description="See which domains open a Vizo website. Domains you use with another hosting company are managed with DNS records." />
    <Panel>
      <div role="group" aria-label="Connection status" className="flex flex-wrap gap-2">{views.map(([value, label]) => <button key={value} type="button" aria-pressed={website === value} className={website === value ? styles.primary : styles.secondary} onClick={() => { setWebsite(value); setPage(1); }}>{label}</button>)}</div>
      <QueryState query={domains} empty={website ? "No domains in this group." : <>You have no domains yet. <TextLink href="/dashboard/domains/search">Find your first domain</TextLink></>}>
        <RowList caption="Domain connections" rows={domains.data ?? []} rowKey={(row) => row.id} columns={[
          { label: "Domain", cell: (row) => <TextLink href={sectionPath(row.id)}>{row.name}</TextLink> },
          { label: "Website", cell: (row) => row.website ?? "None" },
          { label: "Connection", cell: (row) => { const state = connectionState(row.connection); return <Badge label={state.label} tone={state.tone} />; } },
          { label: "SSL", cell: (row) => <Badge value={row.ssl} /> },
          { label: "Action", cell: (row) => <TextLink href={sectionPath(row.id, "website")}>{row.website ? "Manage" : "Choose website"}<span className="sr-only"> for {row.name}</span></TextLink> },
        ]} /><Pager pagination={domains.pagination} disabled={domains.loading} onPage={setPage} /></QueryState>
    </Panel>
  </div>;
}
