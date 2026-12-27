"use client";

import { useState } from "react";
import { z } from "zod";

import { businessSchema } from "../shared/schemas";
import { Pager, QueryState } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";

export type Business = z.infer<typeof businessSchema>;
export type Destination = { kind: "standalone" } | { kind: "business"; business: Business | null } | null;

const businesses = z.array(businessSchema);

export function BusinessPicker({ value, onChange, name }: { value: Business | null; onChange: (business: Business) => void; name: string }) {
  const [page, setPage] = useState(1);
  const query = useDomainQuery("get_api_my_domains_eligible_businesses", businesses, { query: { page } });
  return <QueryState query={query} empty="You have no eligible business. It needs a Vizo website, an active status and your permission to edit it.">
    <ul className="space-y-2">{query.data?.map((business) => <li key={business.id}>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm has-checked:border-indigo-500 has-checked:bg-indigo-50">
        <input type="radio" name={name} checked={value?.id === business.id} onChange={() => onChange(business)} /><span className="break-words">{business.name}</span>
      </label></li>)}</ul>
    <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} />
  </QueryState>;
}

/** The customer must choose. The workspace's current business is never used as a default. */
export function DestinationChoice({ value, onChange }: { value: Destination; onChange: (value: Destination) => void }) {
  const option = "flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm has-checked:border-indigo-500 has-checked:bg-indigo-50";
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={option}><input type="radio" name="destination" className="mt-1" checked={value?.kind === "standalone"} onChange={() => onChange({ kind: "standalone" })} />
        <span><strong className="block">Domain only</strong><span className="text-slate-600">Register the name without connecting a website. You can connect one later.</span></span></label>
      <label className={option}><input type="radio" name="destination" className="mt-1" checked={value?.kind === "business"} onChange={() => onChange({ kind: "business", business: null })} />
        <span><strong className="block">Connect to a Vizo website</strong><span className="text-slate-600">After registration, Vizo starts connecting the domain to the business you choose.</span></span></label>
    </div>
    {value?.kind === "business" && <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4"><legend className="px-1 text-sm font-medium">Choose a business</legend>
      <BusinessPicker name="destination-business" value={value.business} onChange={(business) => onChange({ kind: "business", business })} />
      {value.business && <p role="status" className="text-sm text-slate-700">After registration is confirmed, Vizo will verify ownership, DNS and SSL for <strong>{value.business.name}</strong>. Its current Vizo address keeps working throughout.</p>}
    </fieldset>}
  </div>;
}
