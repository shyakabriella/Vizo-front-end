"use client";

import { useState } from "react";

import { capabilitySchema, catalogSchema } from "../shared/schemas";
import { PageHeader } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { CartPanel } from "./cart-panel";
import { DomainQuotation } from "./domain-quotation";
import { DomainSearch } from "./domain-search";

export function DomainMarketplace({ initial = null }: { initial?: string | null }) {
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const [selected, setSelected] = useState<string | null>(null);
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema, {}, { enabled: selected !== null });
  const extension = catalog.data?.extensions.find((item) => item.extension === selected?.split(".").pop()) ?? null;

  return <div className="space-y-8">
    <PageHeader title="Find your domain" description="Search for a name, get the official Vizo price in RWF, then register it. You do not need a business on Vizo." />
    {!capabilities.data && !capabilities.error ? <p role="status" className="py-6 text-sm text-slate-600">Loading…</p>
      : <CartPanel current={initial} open={capabilities.data?.checkout ?? true} />}
    {capabilities.data?.lookup_enabled === false || (!capabilities.data && !capabilities.error) ? null : <DomainSearch initial={initial} actionLabel="View price for" onSelect={(name) => setSelected(name)}>
      {selected && <DomainQuotation key={selected} name={selected} extension={extension} auto={selected === initial} onClose={() => setSelected(null)} />}
    </DomainSearch>}
  </div>;
}
