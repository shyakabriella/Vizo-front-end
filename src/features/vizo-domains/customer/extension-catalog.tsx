"use client";

import type { z } from "zod";

import { byPopularity } from "./search";
import { countryName } from "../shared/countries";
import type { catalogSchema } from "../shared/schemas";
import { Badge, Panel, QueryState } from "../shared/ui";

export function ExtensionCatalog({ query, onSelect }: {
  query: { data: z.infer<typeof catalogSchema> | null; error: string; loading: boolean; reload: () => void };
  onSelect: (extension: string) => void;
}) {
  return <Panel title="Supported extensions" description="Prices are confirmed in RWF by an official quotation for the exact name you choose.">
    <QueryState query={query}>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{query.data && [...query.data.extensions].sort(byPopularity).map((item) => <li key={item.extension}>
        <button type="button" disabled={!item.enabled} onClick={() => onSelect(item.extension)}
          className="h-full w-full space-y-2 rounded-xl border border-slate-200 p-4 text-left hover:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-60">
          <span className="flex items-center justify-between gap-2"><strong>.{item.extension}</strong>
            <Badge label={!item.enabled ? "Not offered" : item.checkout ? "Open" : "Search only"} tone={item.checkout ? "success" : "neutral"} /></span>
          <span className="block text-xs text-slate-600">Registration period: {item.periods.join(", ")} year</span>
          {item.company_required && <span className="block text-xs text-slate-600">A company name is required.</span>}
          <span className="block text-xs text-slate-600">{item.countries.length ? `Owners in: ${item.countries.map(countryName).join(", ")}` : "No country restriction set by Vizo."}</span>
        </button>
      </li>)}</ul>
    </QueryState>
  </Panel>;
}
