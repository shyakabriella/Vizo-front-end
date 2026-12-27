"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { api } from "@/lib/api";
import { errorMessage } from "./api";

const date = z.string().nullable();
export const domain = z.object({
  public_id: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/),
  hostname: z.string().regex(/^[a-z0-9.-]+$/),
  platform_slot: z.boolean().nullable(),
  primary_slot: z.boolean().nullable(),
  hosting_ready: z.boolean(),
  public_url: z.string().nullable().optional(),
  suspended_at: date,
  removed_at: date,
  connection_records: z.object({ cname: z.string(), ipv4: z.string() }).optional(),
  ownership_verified_at: date,
  dns_verified_at: date,
  tls_verified_at: date,
  certificate_expires_at: date,
  failure_code: z.string().nullable(),
  verification_record: z.object({ name: z.string(), value: z.string(), expires_at: z.string() }).optional(),
});
const inventory = z.object({
  can_manage: z.boolean(),
  launch_enabled: z.boolean(),
  website_status: z.string(),
  domains: z.array(domain),
});

const actionButton = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50";

export function DomainOverview({ business }: { business: string }) {
  const [data, setData] = useState<z.infer<typeof inventory>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void api.get(`/businesses/${encodeURIComponent(business)}/website/domains`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setData(inventory.parse(data)); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [business]);
  const address = data?.domains.find((item) => item.primary_slot) ?? data?.domains.find((item) => item.platform_slot);
  return <div><dt className="text-sm text-slate-600">Domain and HTTPS</dt><dd className="break-all font-medium">
    {address ? <>{address.hostname}<span className="block text-sm">{address.hosting_ready ? "HTTPS ready" : "Hosting checks pending"}</span></>
      : failed ? "Status unavailable" : data ? "No domain assigned" : "Checking domain…"}</dd></div>;
}

export function Domains({ business }: { business: string }) {
  const endpoint = `/businesses/${encodeURIComponent(business)}/website/domains`;
  const [inventoryData, setInventory] = useState<z.infer<typeof inventory>>();
  const [hostname, setHostname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void api.get(endpoint, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setInventory(inventory.parse(data));
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(errorMessage(failure));
    });
    return () => controller.abort();
  }, [endpoint]);

  async function mutate(method: "POST" | "DELETE", suffix: string, data?: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.request({ method, url: endpoint + suffix, data });
      setInventory(inventory.parse((await api.get(endpoint)).data));
      if (!suffix) setHostname("");
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <section data-unsaved={Boolean(hostname) || busy || undefined} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="hosting-heading">
    <h2 className="text-xl font-semibold" id="hosting-heading">Domains and hosting</h2>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {inventoryData ? <>
      <p className="text-sm">Website status <strong className="capitalize">{inventoryData.website_status.replaceAll("_", " ")}</strong>.
        {!inventoryData.launch_enabled && " Public hosting is disabled."}</p>
      {inventoryData.domains.map((item) => <article key={item.public_id} className="space-y-3 rounded-lg border border-slate-200 p-4">
        <h3 className="break-all font-semibold">{item.hostname}</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div><dt>Ownership</dt><dd>{item.platform_slot ? "Assigned by Vizo" : item.ownership_verified_at ? "Verified" : "Pending verification"}</dd></div>
          <div><dt>DNS connection</dt><dd>{item.dns_verified_at ? "Verified" : "Pending"}</dd></div>
          <div><dt>HTTPS</dt><dd>{item.tls_verified_at ? "Verified" : "Pending"}</dd></div>
          {item.certificate_expires_at && <div><dt>Certificate expires</dt><dd>{new Date(item.certificate_expires_at).toLocaleDateString()}</dd></div>}
          {item.primary_slot && <div><dt>Primary domain</dt><dd>Selected</dd></div>}
        </dl>
        {item.public_url && <a className="block text-sm underline" href={`https://${item.hostname}/`}>Open public website</a>}
        {item.suspended_at && <p className="text-sm text-amber-800">Hosting suspended</p>}
        {item.connection_records && item.ownership_verified_at && !item.suspended_at && <div className="text-sm">
          <p>Point a subdomain CNAME to <code>{item.connection_records.cname}</code> or an apex A record to <code>{item.connection_records.ipv4}</code>.</p>
          <p>Remove other A or AAAA records for this hostname before checking the connection.</p>
        </div>}
        {item.verification_record && <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <p>Add this TXT record at your DNS provider, then verify ownership.</p>
          <dl className="mt-2 space-y-1 break-all">
            <div><dt>Name</dt><dd><code>{item.verification_record.name}</code></dd></div>
            <div><dt>Value</dt><dd><code>{item.verification_record.value}</code></dd></div>
          </dl>
        </div>}
        {item.failure_code && <p className="text-sm text-amber-800">{item.failure_code === "txt_not_found"
          ? "The TXT record was not found. Check the name and value and allow time for DNS propagation."
          : item.failure_code === "dns_mismatch" ? "The hostname does not point exclusively to the Vizo origin."
          : item.failure_code === "admin_suspended" ? "An administrator suspended this domain."
          : "DNS verification could not complete. Try again shortly."}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={actionButton} onClick={() => {
            void navigator.clipboard.writeText(`https://${item.hostname}`).then(
              () => setNotice("Address copied."), () => setError("The address could not be copied."),
            );
          }}>Copy address</button>
          {inventoryData.can_manage && item.hosting_ready && !item.primary_slot && <button className={actionButton} disabled={busy}
            onClick={() => void mutate("POST", `/${item.public_id}/primary`)}>Set primary</button>}
          {inventoryData.can_manage && !item.platform_slot && <>
            {item.verification_record && <button className={actionButton} disabled={busy} onClick={() => void mutate("POST", `/${item.public_id}/verify`)}>Verify ownership</button>}
            {item.ownership_verified_at && !item.suspended_at && <button className={actionButton} disabled={busy} onClick={() => void mutate("POST", `/${item.public_id}/check-dns`)}>Check DNS connection</button>}
            {!item.verification_record && <button className={actionButton} disabled={busy} onClick={() => void mutate("POST", `/${item.public_id}/rotate`)}>New verification record</button>}
            <button className={actionButton} disabled={busy} onClick={() => {
              if (window.confirm(`Disconnect ${item.hostname} from this website?`)) void mutate("DELETE", `/${item.public_id}`);
            }}>Disconnect</button>
          </>}
        </div>
      </article>)}
      {inventoryData.can_manage && <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
        event.preventDefault();
        void mutate("POST", "", { hostname });
      }}>
        <label className="grid gap-1 text-sm">Custom hostname
          <input required value={hostname} onChange={(event) => setHostname(event.target.value)} maxLength={254}
            autoCapitalize="none" spellCheck={false} placeholder="www.example.com" className="rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <button className={actionButton} disabled={busy}>Connect domain</button>
      </form>}
    </> : !error && <p role="status">Loading domains…</p>}
  </section>;
}
