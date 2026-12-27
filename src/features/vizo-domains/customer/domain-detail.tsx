"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, humanize } from "../shared/format";
import { businessSchema, capabilitySchema } from "../shared/schemas";
import { actionLabel, connectionState } from "../shared/status";
import { Badge, Facts, Notice, PageHeader, Panel, QueryState, styles, Table, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { AccessPanel } from "./access-panel";
import { DnsPanel } from "./dns-panel";
import { RenewalPanel } from "./renewal-panel";
import { SettingsPanel } from "./settings-panel";
import { SupportThread } from "./support-thread";
import { WebsitePanel } from "./website-panel";

const nullable = z.string().nullable();
const detailSchema = z.object({
  delegated: z.boolean().optional(), actions: z.array(z.string()).optional(), connection: z.string().optional(), business: businessSchema.nullable().optional(),
  holder: z.object({ name: z.string(), company: nullable }).optional(), lock: z.boolean().nullable().optional(), privacy: nullable.optional(),
  domain: z.object({ id: z.number(), name: z.string(), lifecycle: z.string(), expires_at: nullable, order_id: z.string().optional(), registered_at: z.string().optional(), dns: z.string().optional(), ssl: z.string().optional(), certificate_expiry: nullable.optional(), checked_at: nullable.optional(), sync_error: nullable.optional(), registrar_state: z.record(z.string(), z.unknown()).nullable().optional() }),
});
const sslSchema = z.object({ source: z.string(), packs: z.array(z.object({ status: nullable, certificates: z.array(z.object({ status: nullable, expires_on: nullable })) })) });
const trafficSchema = z.object({ source: z.string(), traffic: z.array(z.object({ dimensions: z.object({ datetimeFiveMinutes: z.string() }), sum: z.object({ requests: z.number(), bytes: z.number(), cachedRequests: z.number(), cachedBytes: z.number() }) })) });
const grantRow = z.object({ asset_id: z.number(), rights: z.array(z.string()) });

function SslPanel({ asset, readable }: { asset: number; readable: boolean }) {
  const query = useDomainQuery("get_api_my_domains_asset_feature", sslSchema, { path: { asset, feature: "ssl" } }, { enabled: readable });
  if (!readable) return <Panel title="SSL certificate"><Notice>Certificate checks are not enabled for this service yet.</Notice></Panel>;
  return <Panel title="SSL certificate" description="Read directly from the certificate provider. If your website is hosted elsewhere, that provider normally manages its certificate." actions={<button type="button" className={styles.secondary} disabled={query.loading} onClick={query.reload}>Check again</button>}><QueryState query={query}>{query.data?.packs.length === 0 ? <Notice tone="warning">No certificate was found for this domain.</Notice>
    : <Table caption="Certificates" rows={(query.data?.packs ?? []).flatMap((pack, index) => pack.certificates.map((item, position) => ({ ...item, pack: pack.status, id: `${index}-${position}` })))} rowKey={(row) => row.id} columns={[{ label: "Certificate", cell: (row) => <Badge value={row.status} /> }, { label: "Issue status", cell: (row) => <Badge value={row.pack} /> }, { label: "Expires", cell: (row) => formatDate(row.expires_on) }]} />}</QueryState></Panel>;
}

function TrafficPanel({ asset }: { asset: number }) {
  const query = useDomainQuery("get_api_my_domains_asset_feature", trafficSchema, { path: { asset, feature: "analytics" } });
  const sum = (key: "requests" | "bytes" | "cachedRequests") => query.data?.traffic.reduce((total, row) => total + row.sum[key], 0) ?? 0;
  return <Panel title="Traffic in the last hour"><QueryState query={query}>{query.data?.traffic.length ? <Facts items={[["Requests", sum("requests")], ["Served from cache", sum("cachedRequests")], ["Data", `${(sum("bytes") / 1024).toFixed(1)} KB`]]} /> : <p className="text-sm text-slate-600">No traffic was reported.</p>}{query.data?.source === "fixture" && <Notice>Test data from the simulator.</Notice>}</QueryState></Panel>;
}

const tabs = [["overview", "Overview"], ["website", "Website"], ["dns", "DNS"], ["ssl", "SSL"], ["renewal", "Renewal"], ["settings", "Ownership and settings"], ["access", "Access"], ["analytics", "Traffic"]] as const;
type Tab = (typeof tabs)[number][0];

export function DomainDetail({ asset }: { asset: number }) {
  const [tab, setTab] = useState<Tab>("overview");
  const query = useDomainQuery("get_api_my_domains_asset", detailSchema, { path: { asset } });
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const delegated = query.data?.delegated === true;
  const shared = useDomainQuery("get_api_my_domains_shared", z.array(grantRow), {}, { enabled: delegated });
  const detail = query.data;
  if (!detail || !capabilities.data) return <div className="space-y-6"><PageHeader title="Domain" />{query.status === 404 ? <Notice tone="warning">This domain is not in your account. <TextLink href="/dashboard/domains/portfolio">View my domains</TextLink></Notice> : <><QueryState query={query}>{null}</QueryState>{detail && <QueryState query={capabilities}>{null}</QueryState>}</>}</div>;

  const { domain } = detail;
  const rights = shared.data?.find((item) => item.asset_id === asset)?.rights ?? [];
  // Hides what the server would refuse. The server checks every request again.
  const visible = tabs.filter(([key]) => !delegated || key === "overview" || (["dns", "ssl", "analytics"].includes(key) && rights.includes(key)));
  const active = domain.lifecycle === "active";
  const refresh = query.reload;

  return <div className="space-y-6">
    <PageHeader title={domain.name} description={delegated ? "Shared with you by the domain owner." : undefined}><Badge value={domain.lifecycle} /></PageHeader>
    {query.error && <Notice tone="danger">{query.error}</Notice>}
    {domain.sync_error && <Notice tone="warning">Vizo could not refresh every provider status. Some information may be out of date.</Notice>}
    <div role="tablist" aria-label="Domain sections" className="flex gap-1 overflow-x-auto border-b border-slate-200" onKeyDown={(event) => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = visible[(visible.findIndex(([key]) => key === tab) + step + visible.length) % visible.length][0];
      setTab(next);
      document.getElementById(`tab-${next}`)?.focus();
    }}>{visible.map(([key, label]) => <button key={key} id={`tab-${key}`} type="button" role="tab" aria-selected={tab === key} aria-controls="domain-section" tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}
      className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium ${tab === key ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600"}`}>{label}</button>)}</div>
    <div role="tabpanel" id="domain-section" aria-labelledby={`tab-${tab}`} className="space-y-6">
      {tab === "overview" && <><Panel title="Status"><Facts items={delegated ? [["Expires", formatDate(domain.expires_at)]] : [
        ["Registered", formatDate(domain.registered_at)], ["Expires", formatDate(domain.expires_at)], ["Website", connectionState(detail.connection ?? "none").label], ["DNS", humanize(domain.dns)], ["SSL", humanize(domain.ssl)],
        ["Certificate expires", formatDate(domain.certificate_expiry)], ["Last provider check", domain.checked_at ? formatDate(domain.checked_at, true) : "Not checked yet"], ["Original order", <TextLink key="o" href={`/dashboard/domains/orders/${domain.order_id}`}>View order</TextLink>],
      ]} />{(detail.actions?.length ?? 0) > 0 && <p className="text-sm">Available: {detail.actions?.map(actionLabel).join(". ")}.</p>}</Panel>{domain.order_id && <SupportThread order={domain.order_id} />}</>}
      {tab === "website" && <WebsitePanel asset={asset} domain={domain.name} connection={detail.connection ?? "none"} business={detail.business ?? null} active={active} onChange={refresh} />}
      {tab === "dns" && <DnsPanel asset={asset} domain={domain.name} connected={Boolean(detail.business) && !["none", "disconnected"].includes(detail.connection ?? "none")} writable={active && !domain.sync_error && (!delegated || rights.includes("dns_write"))} capabilities={capabilities.data} />}
      {tab === "ssl" && <SslPanel asset={asset} readable={capabilities.data.ssl_read} />}
      {tab === "renewal" && <RenewalPanel asset={asset} expires={domain.expires_at} active={active} />}
      {tab === "settings" && domain.order_id && detail.holder && <SettingsPanel asset={asset} order={domain.order_id} domain={domain.name} holder={detail.holder} lock={detail.lock ?? null} privacy={detail.privacy ?? null} autoRenew={typeof domain.registrar_state?.auto_renew === "boolean" ? domain.registrar_state.auto_renew : null} active={active} capabilities={capabilities.data} />}
      {tab === "access" && <AccessPanel asset={asset} />}
      {tab === "analytics" && <TrafficPanel asset={asset} />}
    </div>
  </div>;
}
