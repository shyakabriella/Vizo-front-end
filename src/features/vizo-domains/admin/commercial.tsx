"use client";

import { useState } from "react";
import { z } from "zod";

import { countryCodes, countryName } from "../shared/countries";
import { formatDate, formatMoney, humanize } from "../shared/format";
import { capabilitySchema, catalogSchema, termsSchema, type Extension } from "../shared/schemas";
import { Badge, Confirm, Facts, Feedback, Field, Notice, Pager, Panel, QueryState, styles, Table } from "../shared/ui";
import { useDomainAction, useDomainQuery, useNow } from "../shared/use-domain";
import { parseTime } from "../shared/format";

const nullable = z.string().nullable();
const rateRow = z.object({ id: z.number(), extension: z.string(), fx: z.number(), fx_exact: nullable, use_feed: z.number(), markup_bp: z.number(), tax_bp: z.number(), fixed: z.number(), fee: z.number(), discount: z.number(), discount_until: nullable, effective_at: nullable, expires_at: nullable, revoked_at: nullable, created_at: z.string(), actor: z.number() });
const fxRow = z.object({ id: z.number(), source: z.string(), rate: z.number(), observed_at: z.string(), valid_until: z.string() });
const blank = { extension: "com", fx: "", use_feed: false, markup: "", tax: "18", fixed: "0", fee: "0", discount: "0", effective_at: "", expires_at: "", discount_until: "" };
const amount = /^\d{1,9}$/;
const percent = /^(?:\d{1,2}(?:\.\d{1,2})?|100(?:\.0{1,2})?)$/;
const rate = /^\d{1,6}(?:\.\d{1,6})?$/;
const points = (value: string) => Math.round(Number(value) * 100);
const iso = (value: string) => new Date(value).toISOString();

export function Pricing() {
  const now = useNow(60_000);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(blank);
  const [fx, setFx] = useState({ source: "", rate: "", observed_at: "", valid_until: "" });
  const [terms, setTerms] = useState({ version: "", body: "", effective_at: "" });
  const rates = useDomainQuery("get_api_admin_domains_pricing", z.array(rateRow), { query: { page } });
  const exchange = useDomainQuery("get_api_admin_domains_fx", z.array(fxRow));
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema);
  const current = useDomainQuery("get_api_domains_terms", termsSchema);
  const pricing = useDomainAction();
  const feed = useDomainAction();
  const publish = useDomainAction();
  const valid = rate.test(form.fx) && percent.test(form.markup) && percent.test(form.tax) && [form.fixed, form.fee, form.discount].every((value) => amount.test(value));
  const input = (key: keyof typeof blank, label: string, hint?: string, type = "text") => <Field label={label} hint={hint}>{(id, describedBy) => <input id={id} aria-describedby={describedBy} type={type} inputMode={type === "text" ? "decimal" : undefined} className={styles.input} value={String(form[key])} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />}</Field>;
  const state = (row: z.infer<typeof rateRow>) => row.revoked_at ? "Revoked" : row.expires_at && parseTime(row.expires_at) <= now ? "Ended" : row.effective_at && parseTime(row.effective_at) > now ? "Scheduled" : "In effect";

  return <div className="space-y-6">
    <Panel title="Rule for renewals quoted by staff" description="Used only when staff quote a renewal by hand, for domains at a registrar that Vizo cannot instruct. Public prices come from the approved prices above."><Feedback error={pricing.error} notice={pricing.notice} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Extension">{(id) => <select id={id} className={styles.input} value={form.extension} onChange={(event) => setForm({ ...form, extension: event.target.value })}>{catalog.data?.extensions.map((item) => <option key={item.extension}>{item.extension}</option>)}</select>}</Field>
        {input("fx", "RWF per USD", "Used when the exchange-rate feed is off.")}{input("markup", "Markup (%)")}{input("tax", "Tax (%)")}{input("fixed", "Fixed margin (RWF)")}{input("fee", "Service fee (RWF)")}{input("discount", "Discount (RWF)")}
        {input("effective_at", "Starts", "Leave empty to start now.", "datetime-local")}{input("expires_at", "Ends", "Optional", "datetime-local")}{input("discount_until", "Discount ends", "Optional", "datetime-local")}</div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.use_feed} onChange={(event) => setForm({ ...form, use_feed: event.target.checked })} />Use the latest recorded exchange rate</label>
      <Confirm tone="primary" label="Add price rule" confirmLabel="Add rule" disabled={!valid || pricing.busy} message={`Add a rule for .${form.extension}? Renewals that staff quote by hand use it from its start time. Public prices do not change.`} onConfirm={() => void pricing.run("post_api_admin_domains_pricing", z.object({ id: z.number() }), { body: {
        extension: form.extension, fx: form.fx, use_feed: form.use_feed, markup_bp: points(form.markup), tax_bp: points(form.tax), fixed: Number(form.fixed), fee: Number(form.fee), discount: Number(form.discount),
        ...(form.effective_at ? { effective_at: iso(form.effective_at) } : {}), ...(form.expires_at ? { expires_at: iso(form.expires_at) } : {}), ...(form.discount_until ? { discount_until: iso(form.discount_until) } : {}),
      } }, { success: "Price rule added.", onSuccess: () => { setForm({ ...blank, extension: form.extension }); rates.reload(); }, onError: rates.reload })} /></Panel>
    <Panel title="Rules for renewals quoted by staff"><QueryState query={rates} empty="No rules. Staff cannot quote renewals by hand until one is added."><Table caption="Price rules" rows={rates.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Extension", cell: (row) => `.${row.extension}` }, { label: "State", cell: (row) => <Badge label={state(row)} tone={state(row) === "In effect" ? "success" : "neutral"} /> }, { label: "Exchange rate", cell: (row) => row.use_feed ? "Latest recorded" : row.fx_exact ?? row.fx }, { label: "Markup", cell: (row) => `${row.markup_bp / 100}%` }, { label: "Tax", cell: (row) => `${row.tax_bp / 100}%` },
      { label: "Fixed / fee / discount", cell: (row) => `${formatMoney(row.fixed)} / ${formatMoney(row.fee)} / ${formatMoney(row.discount)}` }, { label: "Starts", cell: (row) => formatDate(row.effective_at ?? row.created_at, true) }, { label: "Added by", cell: (row) => `User ${row.actor}` },
      { label: "Action", cell: (row) => row.revoked_at ? "None" : <Confirm label="Revoke" confirmLabel="Revoke rule" disabled={pricing.busy} message={`Revoke this .${row.extension} rule? If no other rule applies, staff cannot quote renewals by hand for this extension.`} onConfirm={() => void pricing.run("delete_api_admin_domains_pricing_rate", z.object({ id: z.number(), revoked: z.boolean() }), { path: { rate: row.id } }, { success: "Rule revoked.", onSuccess: rates.reload, onError: rates.reload })} /> },
    ]} /><Pager pagination={rates.pagination} disabled={rates.loading} onPage={setPage} /></QueryState></Panel>
    <Panel title="Exchange rates" description="A recorded rate can be valid for up to 8 days."><Feedback error={feed.error} notice={feed.notice} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{([["source", "Source reference", "text"], ["rate", "RWF per USD", "text"], ["observed_at", "Observed", "datetime-local"], ["valid_until", "Valid until", "datetime-local"]] as const).map(([key, label, type]) => <Field key={key} label={label}>{(id) => <input id={id} type={type} className={styles.input} value={fx[key]} onChange={(event) => setFx({ ...fx, [key]: event.target.value })} />}</Field>)}</div>
      <Confirm tone="primary" label="Record exchange rate" confirmLabel="Record rate" disabled={feed.busy || !/^[A-Za-z0-9_-]{1,80}$/.test(fx.source) || !rate.test(fx.rate) || !fx.observed_at || !fx.valid_until} message={`Record 1 USD = ${fx.rate} RWF from ${fx.source}? Rates cannot be edited afterwards.`} onConfirm={() => void feed.run("post_api_admin_domains_fx", z.array(fxRow), { body: { source: fx.source, rate: fx.rate, observed_at: iso(fx.observed_at), valid_until: iso(fx.valid_until) } }, { success: "Exchange rate recorded.", onSuccess: () => { setFx({ source: "", rate: "", observed_at: "", valid_until: "" }); exchange.reload(); } })} />
      <QueryState query={exchange} empty="No recorded rates."><Table caption="Exchange rates" rows={exchange.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Source", cell: (row) => row.source }, { label: "RWF per USD", cell: (row) => row.rate }, { label: "Observed", cell: (row) => formatDate(row.observed_at, true) }, { label: "Valid until", cell: (row) => formatDate(row.valid_until, true) }]} /></QueryState></Panel>
    <Panel title="Registration terms" description="Published versions are permanent. Open quotations need the version they were created with."><Feedback error={publish.error} notice={publish.notice} />
      <QueryState query={current}><Facts items={[["Current version", current.data?.version], ["In effect since", formatDate(current.data?.effective_at, true)]]} /><details className="text-sm"><summary className="cursor-pointer font-medium">Read current terms</summary><p className="mt-2 whitespace-pre-wrap">{current.data?.body}</p></details></QueryState>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="New version">{(id) => <input id={id} maxLength={60} className={styles.input} value={terms.version} onChange={(event) => setTerms({ ...terms, version: event.target.value })} />}</Field><Field label="Takes effect">{(id) => <input id={id} type="datetime-local" className={styles.input} value={terms.effective_at} onChange={(event) => setTerms({ ...terms, effective_at: event.target.value })} />}</Field></div>
      <Field label="Terms text">{(id) => <textarea id={id} rows={6} maxLength={50000} className={styles.input} value={terms.body} onChange={(event) => setTerms({ ...terms, body: event.target.value })} />}</Field>
      <Confirm tone="primary" label="Publish terms" confirmLabel="Publish" phrase={terms.version} disabled={publish.busy || !/^[A-Za-z0-9_-]{1,60}$/.test(terms.version) || !terms.body.trim() || !terms.effective_at} message="These terms apply to every new quotation from the date you chose and cannot be edited." onConfirm={() => void publish.run("post_api_admin_domains_terms", termsSchema, { body: { version: terms.version, body: terms.body, effective_at: iso(terms.effective_at) } }, { success: "Terms published.", onSuccess: () => { setTerms({ version: "", body: "", effective_at: "" }); current.reload(); } })} /></Panel>
  </div>;
}

function ExtensionEditor({ item, onSaved }: { item: Extension; onSaved: () => void }) {
  const [form, setForm] = useState({ enabled: item.enabled, company_required: item.company_required, countries: item.countries });
  const [add, setAdd] = useState("");
  const action = useDomainAction();
  return <details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer"><span className="mr-3 font-semibold">.{item.extension}</span><Badge label={item.enabled ? "Offered" : "Disabled"} tone={item.enabled ? "success" : "neutral"} /> <Badge label={item.checkout ? "Checkout open" : "Checkout closed"} tone={item.checkout ? "success" : "neutral"} /></summary>
    <div className="mt-4 space-y-4 text-sm"><Feedback error={action.error} notice={action.notice} />{item.reason === "extension_blocked" && <Notice>Vizo does not sell .{item.extension} through the current registrar, because its cost there is too high. It stays off.</Notice>}<p>Registration period: {item.periods.join(", ")} year. Provider support is checked for each name.{item.reason && ` Status: ${humanize(item.reason).toLowerCase()}.`}</p>
      <label className="flex items-center gap-3"><input type="checkbox" disabled={item.reason === "extension_blocked"} checked={form.enabled} onChange={(event) => setForm({ ...form, enabled: event.target.checked })} />Offer this extension</label>
      <label className="flex items-center gap-3"><input type="checkbox" checked={form.company_required} onChange={(event) => setForm({ ...form, company_required: event.target.checked })} />Require a company name</label>
      <div className="flex flex-wrap items-center gap-2">{form.countries.length ? form.countries.map((code) => <button key={code} type="button" className="rounded-full bg-slate-100 px-3 py-2 text-xs" aria-label={`Remove ${countryName(code)}`} onClick={() => setForm({ ...form, countries: form.countries.filter((value) => value !== code) })}>{countryName(code)} ×</button>) : <span>All countries accepted.</span>}</div>
      <Field label="Limit to country">{(id) => <select id={id} className={styles.input} value={add} onChange={(event) => { const code = event.target.value; if (code) setForm({ ...form, countries: [...form.countries, code].sort() }); setAdd(""); }}><option value="">Add a country</option>{countryCodes.filter((code) => !form.countries.includes(code)).map((code) => <option key={code} value={code}>{countryName(code)}</option>)}</select>}</Field>
      <Confirm tone="primary" label="Save extension" confirmLabel="Save" disabled={action.busy} message={`Apply these rules to .${item.extension}? Paid orders waiting for registration are held if they no longer qualify.`} onConfirm={() => void action.run("put_api_admin_domains_extensions_extension", z.object({ extension: z.string() }), { path: { extension: item.extension }, body: form }, { success: "Extension saved.", onSuccess: onSaved })} /></div></details>;
}

export function Extensions() {
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema);
  return <Panel title="Extensions" description="Rules set here are enforced for quotations, orders and registration."><QueryState query={catalog}><div className="space-y-3">{catalog.data?.extensions.map((item) => <ExtensionEditor key={`${item.extension}-${item.enabled}-${item.company_required}-${item.countries.join()}`} item={item} onSaved={catalog.reload} />)}</div></QueryState></Panel>;
}

export function Providers() {
  const capabilities = useDomainQuery("get_api_admin_domains_providers", capabilitySchema);
  const traffic = useDomainQuery("get_api_admin_domains_analytics", z.object({ source: z.string(), zones_sampled: z.number(), totals: z.record(z.string(), z.number()).nullable(), sample_window_minutes: z.number() }));
  const probe = useDomainAction();
  const data = capabilities.data;
  const onOff = (value: boolean) => value ? "Enabled" : "Disabled";
  return <div className="space-y-6"><Panel title="Provider status" description="Credentials are kept on the server and are never shown here." actions={<button type="button" className={styles.secondary} disabled={probe.busy} onClick={() => void probe.run("post_api_admin_domains_providers_check", z.object({ service: z.string(), checked_at: z.string(), reachable: z.boolean() }), {}, { onSuccess: (result) => { probe.setNotice(result.reachable ? "The registrar lookup responded." : ""); if (!result.reachable) probe.setError("The registrar lookup did not respond."); capabilities.reload(); } })}>{probe.busy ? "Checking…" : "Check registrar"}</button>}>
    <Feedback error={probe.error} notice={probe.notice} />
    <QueryState query={capabilities}>{data && <><Notice tone={data.live_purchases ? "danger" : "info"}>{data.live_purchases ? "Live purchases are on." : `Live purchases are off. Mode: ${data.mode}.`}</Notice>
      <Facts items={[["Checkout", onOff(data.checkout)], ["Reason", data.reason ? humanize(data.reason) : "None"], ["Payment methods", data.payment_methods.map(humanize).join(", ") || "None"], ["Settlement", onOff(data.settlement)], ["Registrar lookup", onOff(data.lookup_enabled)], ["Status sync", onOff(data.status_sync)], ["Last registrar check", typeof data.last_probe?.checked_at === "string" ? `${formatDate(data.last_probe.checked_at, true)}, ${data.last_probe.reachable ? "reachable" : "not reachable"}` : "Not recorded"]]} />
      <h3 className="font-semibold">Capability matrix</h3><Table caption="Provider capabilities" rows={([["Registration", data.registration], ["Payments", data.payments], ["Renewal", data.renew ?? "manual"], ["Automatic renewal setting", data.auto_renew], ["Contact changes", data.contacts], ["Transfer in", data.transfer_in ?? "manual"], ["Transfer out", data.transfer_out ?? "manual"], ["Transfer lock", data.lock ?? "manual"], ["Nameservers", data.nameservers ?? "unavailable"], ["Privacy", data.privacy ?? "manual"], ["DNS changes", data.dns_writes], ["SSL status", data.ssl_read ? "enabled" : "disabled"], ["SSL issuing", data.ssl_issue], ...Object.entries(data.channels).map(([key, value]) => [`Notifications: ${key}`, value] as [string, string])] as [string, string][])} rowKey={(row) => row[0]} columns={[{ label: "Operation", cell: (row) => row[0] }, { label: "Support", cell: (row) => <Badge label={({ fixture: "Simulated", manual: "Manual request", automatic: "Automatic", unavailable: "Not available", disabled: "Disabled", sandbox: "Provider sandbox", enabled: "Enabled" } as Record<string, string>)[row[1]] ?? humanize(row[1])} tone={["enabled", "automatic"].includes(row[1]) ? "success" : "neutral"} /> }]} /></>}</QueryState></Panel>
    <Panel title="Traffic sample"><QueryState query={traffic}>{traffic.data && <Facts items={[["Source", humanize(traffic.data.source)], ["Zones sampled", traffic.data.zones_sampled], ["Window", `${traffic.data.sample_window_minutes} minutes`], ...Object.entries(traffic.data.totals ?? {}).map(([key, value]) => [humanize(key), value] as [string, number])]} />}</QueryState></Panel></div>;
}
