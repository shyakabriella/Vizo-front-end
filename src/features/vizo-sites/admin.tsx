"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminDomains } from "./admin-domains";
import { publicationActionErrors, siteApi, type AdminAction, type PublicationCheck } from "./api";
import { status, templateKeys } from "./content";
import { History, Pagination, Readiness, ReadinessItems } from "./owner";
import { button, field, Feedback, Panel, Preview, RevisionInfo, useRequest } from "./ui";

export function AdminSites() {
  const [showDomains, setShowDomains] = useState(false);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ search: "", status: "", template_key: "", page: 1 });
  const load = useCallback((signal: AbortSignal) => {
    const params = new URLSearchParams({ page: String(filters.page) });
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    if (filters.template_key) params.set("template_key", filters.template_key);
    return siteApi.adminList(params, signal);
  }, [filters]);
  const state = useRequest(load);
  return <div className="space-y-4">
    <h1 className="text-2xl font-semibold">Website reviews</h1>
    <button className={field} onClick={() => setShowDomains(!showDomains)} aria-expanded={showDomains}>Domain inventory</button>
    {showDomains && <AdminDomains />}
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault(); setFilters({ ...filters, search: query.trim(), page: 1 });
    }}>
      <label className="grid gap-1">Search websites<input className={field} value={query} maxLength={150} onChange={(e) => setQuery(e.target.value)} /></label>
      <label className="grid gap-1">Status<select className={field} value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
        <option value="">All statuses</option>{status.options.map((item) => <option key={item} value={item}>{item.replaceAll("_"," ")}</option>)}</select></label>
      <label className="grid gap-1">Template<select className={field} value={filters.template_key} onChange={(e) => setFilters({ ...filters, template_key: e.target.value, page: 1 })}>
        <option value="">All templates</option>{templateKeys.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <button className={button} type="submit">Search</button>
    </form>
    <Feedback error={state?.error ?? null} />
    {!state && <p role="status">Loading websites…</p>}
    {state?.value && <Panel title="Hosted websites">
      {!state.value.launch_enabled && <p>Public website launch is disabled.</p>}
      <ul className="divide-y divide-slate-200">{state.value.websites.map((site) => <li className="py-3" key={site.public_id}>
        <Link className="font-semibold text-indigo-800 underline" href={`/admin/websites/${encodeURIComponent(site.public_id)}`}>{site.business_name}</Link>
        <p>{site.slug} · {site.template_key} · {site.status.replaceAll("_"," ")}</p></li>)}</ul>
      {state.value.websites.length === 0 && <p>No websites match these filters.</p>}
      <Pagination current={filters.page} last={state.value.pagination.last_page} onPage={(page) => setFilters({ ...filters, page })} />
    </Panel>}
  </div>;
}

function AdminHistory({ id, version }: { id: string; version: number }) {
  const [page, setPage] = useState(1);
  const load = useCallback(async (signal: AbortSignal) => ({ data: await siteApi.adminHistory(id, page, signal), version }), [id, page, version]);
  const state = useRequest(load);
  return state?.value ? <History data={state.value.data} onPage={setPage} /> : <Feedback error={state?.error ?? null} />;
}
export function AdminSite({ id, initialPath, expectedRevision }: { id: string; initialPath: string; expectedRevision?: string }) {
  const [version, setVersion] = useState(0);
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState<AdminAction | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [editable, setEditable] = useState(false);
  const load = useCallback((signal: AbortSignal) => Promise.all([
    siteApi.adminDetail(id, signal), siteApi.adminPreview(id, signal), siteApi.adminReadiness(id, signal),
  ]).then((value) => ({ value, version })), [id, version]);
  const state = useRequest(load);
  if (!state?.value) return state?.error ? <Feedback error={state.error} /> : <p role="status">Loading website review…</p>;
  const [detail, view, { readiness }] = state.value.value;
  const site = detail.website;
  const revision = site.status === "pending_review" ? view.submitted_revision : view.approved_revision;
  const review = site.status === "pending_review" ? detail.submitted_revision : detail.approved_revision;
  const matchingRevision = revision && revision.public_id === review?.public_id && revision.content_hash === review.content_hash
    && revision.snapshot?.website.public_id === id && revision.snapshot.business.public_id === detail.business.public_id;
  const stillCurrent = expectedRevision === undefined || revision?.public_id === expectedRevision;
  const safeRevision = stillCurrent && matchingRevision && revision.integrity_valid && revision.snapshot ? revision : null;
  const mode = site.status === "pending_review" ? "submitted" : "approved";
  const current = view.current_editable_preview;
  const currentValid = id === site.public_id && current.website.public_id === id && current.business.public_id === detail.business.public_id
    && current.website.status === site.status;
  const action = detail.publication.administrator_actions.find((item) => item.action === selected);
  const mayApprove = !editable && currentValid && mode === "submitted" && Boolean(safeRevision)
    && revision?.current_content_changed === false && review?.current_content_changed === false && detail.publication.launch_enabled;
  async function perform() {
    if (!action || !action.endpoint_enabled || !action.requirements_met || busy || (action.requires_reason && !reason.trim())) return;
    if (action.action === "approve" && (!mayApprove || !acknowledged || !revision)) return;
    setBusy(true); setActionErrors([]); setNotice("");
    try {
      await siteApi.adminAction(id, action.action, { ...(reason.trim() ? { reason: reason.trim() } : {}),
        ...(action.action === "approve" && revision ? { revision_public_id: revision.public_id } : {}) });
      setNotice("Publication action completed.");
      refresh();
    } catch (error) {
      setActionErrors(publicationActionErrors(error));
      setAcknowledged(false);
    } finally { setBusy(false); }
  }
  function refresh() {
    setVersion((value) => value + 1);
    setActionErrors([]);
    setAcknowledged(false); setSelected(null); setReason(""); setEditable(false);
  }
  if (!currentValid) return <div><Feedback error="The website changed while loading this review." /><button className={button} onClick={refresh}>Reload review</button></div>;
  return <div className="space-y-5">
    <header className="space-y-2"><Link className="underline" href="/admin/websites">Website reviews</Link>
      <h1 className="text-2xl font-semibold">{detail.business.name}</h1>
      <p>{site.template_name} · {site.slug} · {site.status.replaceAll("_"," ")}</p>
      <p>Business status {detail.business.status}{detail.business.suspended ? " · Suspended" : ""}</p>
      <button className={field} onClick={refresh}>Reload review</button>
    </header>
    {actionErrors.length > 0 && <div role="alert" className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
      <p className="font-semibold">The publication action could not be completed</p>
      <ul className="list-disc space-y-1 pl-5">{actionErrors.map((message) => <li key={message}>{message}</li>)}</ul>
    </div>}
    {notice && <p role="status">{notice}</p>}
    <Panel title="Revision review">
      {!stillCurrent && <Feedback error="This private link refers to a different revision. Open the website from the review list to inspect the current revision." />}
      {stillCurrent && revision && <RevisionInfo revision={revision} />}
      {!editable && (safeRevision?.snapshot ? <Preview key={safeRevision.public_id} content={safeRevision.snapshot} mode={mode} revisionId={safeRevision.public_id} initialPath={initialPath} />
        : <p>{site.status === "pending_review" ? "The submitted revision is unavailable or failed verification. Reload or request a new submission." : "No active approved revision."}</p>)}
      <button className={field} aria-expanded={editable} onClick={() => { setEditable(!editable); setAcknowledged(false); }}>
        {editable ? "Hide editable content" : "Inspect current editable content"}</button>
      {editable && <Preview content={current} mode="editable" />}
    </Panel>
    <Panel title="Publication actions">
      <div className="space-y-3">{detail.publication.administrator_actions.map((item) => {
        const blockers: PublicationCheck[] = item.blocking_requirements?.slice() ?? item.blockers.flatMap((code) => {
          if (code === "publication_requirements_not_met" && readiness.publication_blockers.length) {
            return readiness.publication_blockers.map((check) => ({ ...check, passed: check.passed === null ? null : false }));
          }
          return { key: code, label: code.replaceAll("_", " "), passed: false };
        });
        if (item.action === "approve" && item.requirements_met && !mayApprove) {
          blockers.push({ key: "review_preview", label: "Submitted revision review", passed: null,
            message: editable ? "Hide the editable content and review the submitted revision before approving."
              : "Reload the review and verify the current submitted revision before approving." });
        }
        const blocked = blockers.length > 0;
        return <div key={item.action} className="space-y-2">
          <button className={field} disabled={busy || !item.endpoint_enabled || !item.requirements_met || item.action === "approve" && !mayApprove}
            aria-describedby={blocked ? `publication-${item.action}-blockers` : undefined}
            onClick={() => { setSelected(item.action); setActionErrors([]); setAcknowledged(false); setReason(""); }}>{item.action}</button>
          {blocked && <div id={`publication-${item.action}-blockers`} className="rounded-lg border border-slate-200 p-3">
            <h3 className="mb-2 font-semibold">{item.action === "approve" ? "Approval is blocked" : "Action is blocked"}</h3>
            <ReadinessItems checks={blockers} />
          </div>}
        </div>;
      })}</div>
      {action && <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); void perform(); }}>
        <label className="grid gap-1">Reason {action.requires_reason ? "(required)" : "(optional)"}
          <textarea className={field} required={action.requires_reason} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        {action.action === "approve" && <label className="flex items-start gap-2"><input type="checkbox" checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)} />I reviewed submitted revision {revision?.public_id}.</label>}
        <button className={button} disabled={busy || action.requires_reason && !reason.trim() || action.action === "approve" && (!mayApprove || !acknowledged)}>
          Confirm {action.action}</button>
      </form>}
    </Panel>
    <Readiness data={readiness} />
    <AdminHistory id={id} version={version} />
  </div>;
}
