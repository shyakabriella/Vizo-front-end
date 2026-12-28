"use client";

import { z } from "zod";

import { daysUntil, formatDate, formatMoney, humanize } from "../shared/format";
import { connectionState } from "../shared/status";
import { Badge, Facts, Notice, Panel, QueryState, styles, Table, TextLink, Unavailable } from "../shared/ui";
import { useDomainQuery, useNow } from "../shared/use-domain";
import { AccessPanel } from "./access-panel";
import { EventHistory } from "./activity";
import { DnsPanel, zoneSchema } from "./dns-panel";
import { useDomain, type DomainView } from "./domain-workspace";
import { AddressPanel, AutoRenewPanel, ServiceRequests } from "./registration-requests";
import { ContactPanel, LockPanel, NameserverForm, TransferCodePanel } from "./registrar-controls";
import { renewalSchema, RenewalPanel } from "./renewal-panel";
import { RenewalHistory } from "./renewals";
import { SupportThread } from "./support-thread";
import { WebsitePanel } from "./website-panel";
import { sectionPath, type SectionKey } from "./workspace-nav";

const nullable = z.string().nullable();
const sslSchema = z.object({ source: z.string(), packs: z.array(z.object({ status: nullable, certificates: z.array(z.object({ status: nullable, expires_on: nullable })) })) });
const trafficSchema = z.object({ source: z.string(), traffic: z.array(z.object({ dimensions: z.object({ datetimeFiveMinutes: z.string() }), sum: z.object({ requests: z.number(), bytes: z.number(), cachedRequests: z.number(), cachedBytes: z.number() }) })) });

/** What the customer should look at next, taken only from states reported by the server. */
function advice(view: DomainView, days: number | null): [string, SectionKey][] {
  const { domain } = view.detail;
  const list: [string, SectionKey][] = [];
  if (!view.active) list.push(["This domain is not active. Contact support to see what is still possible.", "activity"]);
  else if (days !== null && days <= 30) list.push([`This domain expires in ${days} days. Ask for a renewal price.`, "renewal"]);
  if (view.connection === "requested") list.push(["Start the website connection.", "website"]);
  if (view.connection === "verification_required") list.push(["Verify that you own this domain to finish the website connection.", "website"]);
  if (view.connection === "dns_required") list.push(["Complete the DNS step of the website connection.", "website"]);
  if (["failed", "expiry_risk", "expired"].includes(domain.ssl ?? "")) list.push(["Check the SSL certificate.", "security"]);
  if (view.active && !view.linked) list.push(["Choose what this domain should open: a Vizo website or another host.", "website"]);
  return list;
}

function OwnerOverview() {
  const view = useDomain();
  const { asset, detail, active } = view;
  const { domain } = detail;
  const days = daysUntil(domain.expires_at, useNow(60_000));
  const renewal = useDomainQuery("get_api_my_domains_asset_renewal", renewalSchema, { path: { asset } });
  const next = advice(view, days);
  const link = (key: SectionKey, text: string) => <TextLink href={sectionPath(asset, key)}>{text}</TextLink>;
  return <>
    {next.length > 0 && <Panel title="Recommended next steps"><ul className="divide-y divide-slate-100">{next.map(([text, key]) => <li key={text} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0"><span>{text}</span>{link(key, "Open")}</li>)}</ul></Panel>}
    <Panel title="Registration"><Facts items={[
      ["Registered", formatDate(domain.registered_at)], ["Expires", `${formatDate(domain.expires_at)}${active && days !== null && days >= 0 ? `, ${days} days left` : ""}`],
      ["Renewal price", renewal.data?.current_quote ? formatMoney(renewal.data.current_quote.price.rwf) : link("renewal", "Ask for a price")],
      ["Registered owner", detail.holder?.name || "Not available"], ["Registered through", "Vizo Domains"], ["Original order", <TextLink key="o" href={`/dashboard/domains/orders/${domain.order_id}`}>View order</TextLink>],
    ]} /></Panel>
    <Panel title="Current setup"><Facts items={[
      ["Website", detail.business && view.linked ? `${detail.business.name}: ${connectionState(view.connection).label}` : link("website", "Choose a website")], ["DNS", <Badge key="d" value={domain.dns} />], ["Nameservers", link("nameservers", "View nameservers")],
      ["SSL", <Badge key="s" value={domain.ssl} />], ["Certificate expires", formatDate(domain.certificate_expiry)], ["Last provider check", domain.checked_at ? formatDate(domain.checked_at, true) : "Not checked yet"],
    ]} /></Panel>
    <Panel title="Recent activity" actions={link("activity", "View all")}><EventHistory asset={asset} limit={5} /></Panel>
  </>;
}

export function OverviewSection() {
  const { delegated, detail } = useDomain();
  return delegated ? <Panel title="Registration"><Facts items={[["Expires", formatDate(detail.domain.expires_at)]]} /></Panel> : <OwnerOverview />;
}

/** Without a connected provider the server cannot read the zone, so nothing is requested. */
function DnsOff() {
  return <Panel title="DNS management is switched off"><Notice tone="warning">Vizo cannot show or change DNS records right now. Records that already exist are not affected. <TextLink href="/dashboard/domains/support">Contact support</TextLink> if you need an urgent change.</Notice></Panel>;
}

export function DnsSection() {
  const { asset, detail, linked, active, delegated, rights, capabilities } = useDomain();
  if (detail.domain.nameserver_mode === "custom") return <Panel title="DNS is managed somewhere else"><p className="text-sm text-slate-700">This domain uses the nameservers of another provider. Change its DNS records there. Records added at Vizo would have no effect.</p>
    {!delegated && <p className="text-sm">To manage the records here, <TextLink href={sectionPath(asset, "nameservers")}>switch to Vizo DNS</TextLink>.</p>}</Panel>;
  if (capabilities.mode === "disabled") return <DnsOff />;
  return <DnsPanel asset={asset} domain={detail.domain.name} connected={linked} writable={active && !detail.domain.sync_error && (!delegated || rights.includes("dns_write"))} capabilities={capabilities} />;
}

export function NameserversSection() {
  const { controls, detail } = useDomain();
  return controls.includes("nameservers") || detail.domain.nameserver_mode === "custom" ? <NameserverForm /> : <FixedNameservers />;
}

/** Domains whose registrar requires its own nameservers. */
function FixedNameservers() {
  const { asset, detail, delegated, capabilities } = useDomain();
  const off = capabilities.mode === "disabled";
  const zone = useDomainQuery("get_api_my_domains_asset_feature", zoneSchema, { path: { asset, feature: "dns" }, query: { page: 1 } }, { enabled: !off });
  if (off) return <DnsOff />;
  return <><Panel title="Current nameservers" actions={<button type="button" className={styles.secondary} disabled={zone.loading} onClick={zone.reload}>Check again</button>}>
    <QueryState query={zone}>{zone.data?.nameservers?.length ? <ul className="space-y-2">{zone.data.nameservers.map((item) => <li key={item}><code className="break-all text-sm">{item}</code></li>)}</ul> : <Notice>The provider did not report nameservers for this domain.</Notice>}</QueryState>
    {!delegated && <Facts items={[["DNS status", <Badge key="d" value={detail.domain.dns} />], ["Last provider check", detail.domain.checked_at ? formatDate(detail.domain.checked_at, true) : "Not checked yet"]]} />}
    <p className="text-sm text-slate-600">Nameservers decide where the DNS records of a domain are kept. These are already the required ones, so you have nothing to change.</p></Panel>
  <Unavailable title="Use other nameservers"><p>The registrar behind Vizo requires its own nameservers, so they cannot be replaced. For a website or email somewhere else you normally do not need to: add its records under <TextLink href={sectionPath(asset, "dns")}>DNS records</TextLink>.</p>
    {!delegated && <p>If a provider insists on its own nameservers, the domain must first <TextLink href="/dashboard/domains/transfers">move to another registrar</TextLink>.</p>}</Unavailable></>;
}

export function WebsiteSection() {
  const { asset, detail, connection, linked, active, reload } = useDomain();
  return <WebsitePanel asset={asset} domain={detail.domain.name} connection={connection} linked={linked} business={detail.business ?? null} active={active} onChange={reload} />;
}

export function RedirectsSection() {
  const { asset } = useDomain();
  return <Unavailable title="Redirects"><p>Vizo cannot forward a domain to another web address yet.</p>
    <p>If your hosting company offers forwarding, point this domain to it under <TextLink href={sectionPath(asset, "dns")}>DNS records</TextLink> and set up the redirect there. To open a Vizo website, use <TextLink href={sectionPath(asset, "website")}>Website</TextLink>.</p></Unavailable>;
}

function SslPanel() {
  const { asset, capabilities } = useDomain();
  const query = useDomainQuery("get_api_my_domains_asset_feature", sslSchema, { path: { asset, feature: "ssl" } }, { enabled: capabilities.ssl_read });
  if (!capabilities.ssl_read) return <Panel title="SSL certificate"><Notice>Certificate checks are not enabled for this service yet.</Notice></Panel>;
  const rows = (query.data?.packs ?? []).flatMap((pack, index) => pack.certificates.map((item, position) => ({ ...item, pack: pack.status, id: `${index}-${position}` })));
  return <Panel title="SSL certificate" description="Read from the certificate provider. If your website is hosted elsewhere, that company normally manages its certificate." actions={<button type="button" className={styles.secondary} disabled={query.loading} onClick={query.reload}>Check again</button>}>
    <QueryState query={query}>{rows.length === 0 ? <Notice tone="warning">No certificate was found for this domain.</Notice> : <Table caption="Certificates" rows={rows} rowKey={(row) => row.id} columns={[{ label: "Certificate", cell: (row) => <Badge value={row.status} /> }, { label: "Issue status", cell: (row) => <Badge value={row.pack} /> }, { label: "Expires", cell: (row) => formatDate(row.expires_on) }]} />}</QueryState></Panel>;
}

export function SecuritySection() {
  const { detail, delegated, controls } = useDomain();
  if (delegated) return <SslPanel />;
  const { lock, privacy } = detail;
  return <><Panel title="Registration protection"><Facts items={[["Transfer lock", lock === null || lock === undefined ? "Not reported by the registrar" : lock ? "Locked" : "Unlocked"], ["Registration privacy", privacy ? humanize(privacy) : "Not reported by the registrar"]]} /></Panel>
    <SslPanel />
    {controls.includes("lock") && <LockPanel />}
    {controls.includes("transfer_code") && <TransferCodePanel />}
    <ServiceRequests operations={[...(controls.includes("lock") ? [] : ["lock"] as const), "privacy", ...(controls.includes("transfer_code") ? [] : ["transfer"] as const)]} />
    <Unavailable title="DNSSEC"><p>Vizo cannot switch DNSSEC on or off, or show its status, for a customer domain yet.</p></Unavailable></>;
}

export function AccessSection() {
  return <AccessPanel asset={useDomain().asset} />;
}

export function RenewalSection() {
  const { asset, detail, active, capabilities, controls } = useDomain();
  return <><RenewalPanel asset={asset} expires={detail.domain.expires_at} active={active} />{capabilities.auto_renew !== "unavailable" && !controls.length && <AutoRenewPanel />}<RenewalHistory asset={asset} />
    <p className="text-sm text-slate-600">Reminders are sent before the expiry date when notifications are on. <TextLink href="/dashboard/domains/notifications">Notification settings</TextLink></p></>;
}

export function ContactsSection() {
  const { detail, controls } = useDomain();
  return <><Panel title="Registered owner" description="The legal owner recorded for this domain."><Facts items={[["Name", detail.holder?.name || "Not available"], ["Company", detail.holder?.company ?? "None"]]} /></Panel>{controls.includes("contact") && <ContactPanel />}<AddressPanel /><ServiceRequests operations={["contacts"]} /></>;
}

export function ActivitySection() {
  const { asset, detail } = useDomain();
  return <><Panel title="History"><EventHistory asset={asset} /></Panel>{detail.domain.order_id && <SupportThread order={detail.domain.order_id} />}</>;
}

export function TrafficSection() {
  const { asset } = useDomain();
  const query = useDomainQuery("get_api_my_domains_asset_feature", trafficSchema, { path: { asset, feature: "analytics" } });
  const rows = query.data?.traffic ?? [];
  const sum = (key: "requests" | "bytes" | "cachedRequests") => rows.reduce((total, row) => total + row.sum[key], 0);
  return <Panel title="Traffic in the last hour"><QueryState query={query}>{rows.length ? <Facts items={[["Requests", sum("requests")], ["Served from cache", sum("cachedRequests")], ["Data", `${(sum("bytes") / 1024).toFixed(1)} KB`]]} /> : <p className="text-sm text-slate-600">No traffic was reported.</p>}{query.data?.source === "fixture" && <Notice>Test data from the simulator.</Notice>}</QueryState></Panel>;
}
