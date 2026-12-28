"use client";

import { useState } from "react";
import { z } from "zod";

import type { Capabilities } from "../shared/schemas";
import { Badge, Confirm, Feedback, Field, Notice, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { emptyRecord, filterRecords, recordBody, recordInput, recordProblem, recordSchema, recordTypes, recordValue, type DnsRecord, type RecordInput, type RecordType } from "./dns-record";
import { sectionPath } from "./workspace-nav";

export const zoneSchema = z.object({ nameservers: z.array(z.string()).nullable(), page: z.number(), pages: z.number().nullable(), records: z.array(recordSchema) });
const saved = z.object({ record: z.number(), status: z.string() });

const presets: [string, Partial<RecordInput>][] = [
  ["Website address", { type: "A", label: "@" }], ["www alias", { type: "CNAME", label: "www" }], ["Email server", { type: "MX", label: "@" }], ["Verification text", { type: "TXT", label: "@" }],
];

export function DnsPanel({ asset, domain, writable, connected, capabilities }: { asset: number; domain: string; writable: boolean; connected: boolean; capabilities: Capabilities }) {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<DnsRecord | null>(null);
  const [form, setForm] = useState<RecordInput | null>(null);
  const [find, setFind] = useState("");
  const [type, setType] = useState("");
  const query = useDomainQuery("get_api_my_domains_asset_feature", zoneSchema, { path: { asset, feature: "dns" }, query: { page } });
  const action = useDomainAction();
  const editable = writable && capabilities.dns_writes !== "disabled";
  const records = query.data?.records ?? [];
  const shown = filterRecords(records, find, type);
  const pages = query.data?.pages ?? 1;
  const problem = form ? recordProblem(form, domain, records, editing) : null;
  const set = (values: Partial<RecordInput>) => setForm((current) => current && { ...current, ...values });
  const close = () => { setForm(null); setEditing(null); };

  function save() {
    if (!form || problem) return;
    const path: Record<string, number> = editing?.record_id ? { asset, record: editing.record_id } : { asset };
    void action.run(editing?.record_id ? "put_api_my_domains_asset_dns_record" : "post_api_my_domains_asset_dns", saved, { path, body: recordBody(form) }, {
      success: "The DNS provider confirmed this record.", onSuccess: () => { close(); query.reload(); },
      onError: (_, outcome) => { query.reload(); if (outcome === "uncertain") { close(); action.setError("The provider did not confirm this change. It was sent for review. Check the list before trying again."); } },
    });
  }

  return <><Panel title="Use this domain with any provider" description="Vizo hosting is optional. Copy the records your website or email provider gives you, then add them below.">
    <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700"><li>A website usually needs an A record for @ and a CNAME for www.</li><li>Email usually needs MX records and TXT records from your email provider. Vizo does not include a mailbox.</li><li>For a website hosted elsewhere, that hosting provider normally issues the SSL certificate.</li></ul>
    <p className="text-sm text-slate-700">Nameservers: <strong className="break-all">{query.data?.nameservers?.join(", ") || "not reported"}</strong>. <TextLink href={sectionPath(asset, "nameservers")}>About nameservers</TextLink></p>
    {editable && !form && <div className="flex flex-wrap gap-2">{presets.map(([label, values]) => <button key={label} type="button" className={styles.secondary} disabled={connected && values.type === "A"} onClick={() => { setEditing(null); setForm({ ...emptyRecord, ...values }); }}>{label}</button>)}</div>}
    {connected && <Notice>The root address is managed by your connected Vizo website. Disconnect it under <TextLink href={sectionPath(asset, "website")}>Website</TextLink> before pointing this domain to another host.</Notice>}
  </Panel>
  <Panel title="DNS records" actions={<div className="flex gap-2"><button type="button" className={styles.secondary} disabled={query.loading} onClick={query.reload}>Verify records</button>
    {editable && !form && <button type="button" className={styles.primary} onClick={() => { setEditing(null); setForm(emptyRecord); }}>Add record</button>}</div>}>
    <p className="text-sm text-slate-600">Changes can take time to reach every network. Records created by Vizo or the provider are protected and shown for reference.</p>
    {!editable && <Notice>{writable ? "DNS changes are not enabled for this service yet. Records are read-only." : "You have read-only access to these records."}</Notice>}
    <Feedback error={action.error} notice={action.notice} />
    {form && <form onSubmit={(event) => { event.preventDefault(); if (!editing) save(); }} className="space-y-4 rounded-xl border border-indigo-200 p-4" aria-label={editing ? "Edit DNS record" : "Add DNS record"}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Type">{(id) => <select id={id} className={styles.input} value={form.type} disabled={Boolean(editing)} onChange={(event) => set({ type: event.target.value as RecordType, proxied: false, label: event.target.value === "SRV" ? "_sip._tcp" : form.label.startsWith("_sip") ? "@" : form.label })}>{recordTypes.map((type) => <option key={type}>{type}</option>)}</select>}</Field>
        <Field label="Name" hint={`@ means ${domain}`}>{(id, hint) => <input id={id} aria-describedby={hint} className={styles.input} value={form.label} disabled={Boolean(editing)} maxLength={200} autoCapitalize="none" spellCheck={false} onChange={(event) => set({ label: event.target.value.toLowerCase() })} />}</Field>
        <Field label={form.type === "A" ? "IPv4 address" : form.type === "AAAA" ? "IPv6 address" : form.type === "TXT" ? "Text" : "Target"}>{(id) => <input id={id} className={styles.input} value={form.content} maxLength={form.type === "TXT" ? 2048 : 255} autoCapitalize="none" spellCheck={false} onChange={(event) => set({ content: event.target.value })} />}</Field>
        <Field label="TTL in seconds">{(id) => <input id={id} inputMode="numeric" className={styles.input} value={form.ttl} disabled={form.proxied} onChange={(event) => set({ ttl: event.target.value })} />}</Field>
        {["MX", "SRV"].includes(form.type) && <Field label="Priority">{(id) => <input id={id} inputMode="numeric" className={styles.input} value={form.priority} onChange={(event) => set({ priority: event.target.value })} />}</Field>}
        {form.type === "SRV" && <><Field label="Weight">{(id) => <input id={id} inputMode="numeric" className={styles.input} value={form.weight} onChange={(event) => set({ weight: event.target.value })} />}</Field><Field label="Port">{(id) => <input id={id} inputMode="numeric" className={styles.input} value={form.port} onChange={(event) => set({ port: event.target.value })} />}</Field></>}
        {form.type === "CAA" && <Field label="Tag">{(id) => <select id={id} className={styles.input} value={form.tag} onChange={(event) => set({ tag: event.target.value })}><option>issue</option><option>issuewild</option></select>}</Field>}
      </div>
      {["A", "AAAA", "CNAME"].includes(form.type) && <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.proxied} onChange={(event) => set({ proxied: event.target.checked })} />Send traffic through Cloudflare (TTL is automatic)</label>}
      {problem && form.content && <p role="alert" className="text-sm text-red-700">{problem}</p>}
      <div className="flex flex-wrap gap-2">{editing ? <Confirm tone="primary" label={action.busy ? "Saving…" : "Save changes"} confirmLabel="Change record" disabled={Boolean(problem) || action.busy} onConfirm={save}
        message={<>Change the {editing.type} record <strong className="break-all">{editing.name}</strong> from <strong className="break-all">{recordValue(editing)}</strong> to <strong className="break-all">{form.content.trim()}</strong>? A wrong value can stop your website or email.</>} />
        : <button type="submit" className={styles.primary} disabled={Boolean(problem) || action.busy}>{action.busy ? "Saving…" : "Create record"}</button>}<button type="button" className={styles.secondary} disabled={action.busy} onClick={close}>Close</button></div>
    </form>}
    <QueryState query={query}>
      {records.length > 0 && <div className="flex flex-col gap-3 sm:flex-row"><input type="search" aria-label="Search DNS records" placeholder="Name or value" value={find} maxLength={200} onChange={(event) => setFind(event.target.value)} className={`${styles.input} sm:flex-1`} />
        <select aria-label="Record type" value={type} onChange={(event) => setType(event.target.value)} className={`${styles.input} sm:w-44`}><option value="">All types</option>{[...new Set(records.map((record) => record.type))].sort().map((item) => <option key={item}>{item}</option>)}</select></div>}
      {pages > 1 && (find || type) && <p className="text-sm text-slate-600">The search covers page {page} of {pages}. Open the other pages to search them.</p>}
      {shown.length === 0 ? <p className="text-sm text-slate-600">{records.length ? "No record matches this search." : "No records found."}</p> : <RowList caption={`DNS records for ${domain}`} rows={shown} rowKey={(row) => row.record_id ?? `${row.type}-${row.name}-${recordValue(row)}`} columns={[
        { label: "Name", cell: (row) => <span className="break-all">{row.name}</span> }, { label: "Type", cell: (row) => row.type }, { label: "Value", cell: (row) => <span className="break-all">{recordValue(row)}</span> },
        { label: "TTL", cell: (row) => row.proxied || row.ttl === 1 ? "Automatic" : row.ttl }, { label: "Managed by", cell: (row) => <Badge label={row.record_id ? "You" : "Vizo, protected"} tone="neutral" /> },
        { label: "Actions", cell: (row) => row.record_id && editable ? <div className="flex flex-wrap gap-2"><button type="button" className={styles.secondary} aria-label={`Edit ${row.type} ${row.name}`} disabled={action.busy} onClick={() => { setEditing(row); setForm(recordInput(row, domain)); }}>Edit</button>
          <Confirm label="Delete" confirmLabel="Delete record" disabled={action.busy} message={<>Delete the {row.type} record <strong className="break-all">{row.name}</strong>? Services using it will stop resolving.</>} onConfirm={() => void action.run("delete_api_my_domains_asset_dns_record", saved, { path: { asset, record: row.record_id as number } }, { success: "Record deleted.", onSuccess: query.reload, onError: query.reload })} /></div> : "Read-only" },
      ]} />}
      {(query.data?.pages ?? 1) > 1 && <div className="flex items-center gap-3"><button type="button" className={styles.secondary} disabled={page <= 1 || query.loading} onClick={() => setPage(page - 1)}>Previous</button><span className="text-sm">Page {page} of {query.data?.pages}</span><button type="button" className={styles.secondary} disabled={page >= (query.data?.pages ?? 1) || query.loading} onClick={() => setPage(page + 1)}>Next</button></div>}
    </QueryState>
  </Panel></>;
}
