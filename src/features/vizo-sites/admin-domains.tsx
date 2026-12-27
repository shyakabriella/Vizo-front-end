"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { z } from "zod";

import { api } from "@/lib/api";
import { errorMessage } from "./api";
import { Pagination } from "./owner";
import { domain } from "./domains";
import { button, field, Feedback, useRequest } from "./ui";

const inventory = z.object({
  domains: z.array(domain.extend({ website_public_id: z.ulid().nullable(), business_name: z.string().nullable() })),
  current_page: z.number(),
  last_page: z.number(),
  launch_enabled: z.boolean(),
});
const history = z.object({ events: z.array(z.object({ action: z.string(), created_at: z.string() })) });
const endpoint = "/admin/website-domains";

export function AdminDomains() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ search: "", state: "", page: 1 });
  const [events, setEvents] = useState<{ id: string; history: z.infer<typeof history> }>();
  const [failure, setFailure] = useState("");
  const load = useCallback(async (signal: AbortSignal) => {
    const params = new URLSearchParams({ page: String(filters.page) });
    if (filters.search) params.set("search", filters.search);
    if (filters.state) params.set("state", filters.state);
    return inventory.parse((await api.get(`${endpoint}?${params}`, { signal })).data);
  }, [filters]);
  const result = useRequest(load);
  const state = result?.value;

  async function act(id: string, action: "history" | "suspend") {
    setFailure("");
    try {
      if (action === "history") {
        setEvents({ id, history: history.parse((await api.get(`${endpoint}/${id}/history`)).data) });
      } else {
        await api.post(`${endpoint}/${id}/suspend`);
        setFilters((value) => ({ ...value }));
      }
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  return <section className="space-y-4 rounded-lg border p-4">
    <h2 className="text-xl font-semibold">Domain inventory</h2>
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault();
      setFilters({ ...filters, search: search.trim(), page: 1 });
    }}>
      <label className="grid gap-1">Hostname<input className={field} value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <label className="grid gap-1">State<select className={field} value={filters.state} onChange={(event) => setFilters({ ...filters, state: event.target.value, page: 1 })}>
        <option value="">All domains</option>
        <option value="pending">Pending</option><option value="failed">Failed</option>
        <option value="suspended">Suspended</option><option value="removed">Removed</option>
      </select></label>
      <button className={button}>Search domains</button>
    </form>
    {(failure || result?.error) && <Feedback error={failure || result?.error || null} />}
    {state && <>
      <p className="text-sm">Global hosted launch {state.launch_enabled ? "enabled" : "disabled"}.</p>
      {state.domains.length === 0 && <p>No domains match.</p>}
      <ul className="grid gap-3 md:grid-cols-2">{state.domains.map((item) => <li key={item.public_id} className="space-y-2 rounded-lg border p-3">
        <h3 className="break-all font-semibold">{item.hostname}</h3>
        {item.website_public_id && <Link className="text-sm underline" href={`/admin/websites/${item.website_public_id}`}>{item.business_name || "Website review"}</Link>}
        <dl className="grid grid-cols-3 text-sm">
          <div><dt>Ownership</dt><dd>{item.platform_slot || item.ownership_verified_at ? "Verified" : "Pending"}</dd></div>
          <div><dt>DNS</dt><dd>{item.dns_verified_at ? "Verified" : "Pending"}</dd></div>
          <div><dt>HTTPS</dt><dd>{item.tls_verified_at ? "Verified" : "Pending"}</dd></div>
        </dl>
        {item.certificate_expires_at && <p className="text-sm">Certificate expiry {new Date(item.certificate_expires_at).toLocaleDateString()}</p>}
        {item.failure_code && <p className="text-sm">{item.failure_code.replaceAll("_", " ")}</p>}
        <div className="flex flex-wrap gap-2">
          <button className={field} onClick={() => void act(item.public_id, "history")}>Audit history</button>
          {!item.removed_at && !item.suspended_at && <button className={field} onClick={() => {
            if (window.confirm(`Suspend hosting for ${item.hostname}?`)) void act(item.public_id, "suspend");
          }}>Suspend</button>}
        </div>
        {events?.id === item.public_id && <ol className="text-sm">{events.history.events.map((event, index) =>
          <li key={index}>{event.created_at} {event.action.replaceAll("_", " ")}</li>)}</ol>}
      </li>)}</ul>
      <Pagination current={state.current_page} last={state.last_page} onPage={(page) => setFilters({ ...filters, page })} />
    </>}
  </section>;
}
