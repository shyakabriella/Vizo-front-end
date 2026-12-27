"use client";
import { CircleAlert, CircleCheck, Clock3 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { z } from "zod";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { getMedia } from "@/services/media.service";
import { errorMessage, siteApi, type PublicationCheck } from "./api";
import { DomainOverview, Domains } from "./domains";
import { PageManager } from "./page-manager";
import { SeoDashboard } from "./seo-dashboard";
import { Designer } from "./designer";
import { WebsiteMediaImage, WebsiteRenderer } from "./renderer";
import { retainsPageWorkspace, tabUrl, websiteTab, websiteTabs, type WebsiteTab } from "./workspace-tabs";
import { color, sections, templateKeys, type WebsiteContent } from "./content";
import { button, field, Feedback, Panel, Preview, RevisionInfo, useRequest } from "./ui";

type Overview = Awaited<ReturnType<typeof siteApi.overview>>["website"];
type Nav = Awaited<ReturnType<typeof siteApi.navigation>>;
type Templates = Awaited<ReturnType<typeof siteApi.templates>>;
type Ready = Awaited<ReturnType<typeof siteApi.readiness>>["readiness"];
type HistoryData = Awaited<ReturnType<typeof siteApi.history>>;
const actionLabels: Record<string,string> = { submit: "Submit for review", withdraw: "Withdraw submission",
  pause: "Pause publication", resume: "Resume publication", reopen: "Reopen for editing" };
const mediaItem = z.object({ public_id: z.string().regex(/^MED-[A-Z0-9]{10}$/), name: z.string(), url: z.string(),
  is_active: z.boolean(), mime_type: z.string(), alt_text: z.string().nullish() });

export function ReadinessItems({ checks }: { checks: PublicationCheck[] }) {
  return <ul className="space-y-2">{checks.map((check) => {
    const passed = check.passed === true;
    const pending = check.passed == null;
    const Icon = passed ? CircleCheck : pending ? Clock3 : CircleAlert;
    const tone = passed ? "text-emerald-700" : pending ? "text-amber-700" : "text-red-700";
    return <li key={check.key} className="flex items-start gap-2">
      <Icon aria-hidden="true" size={18} className={`mt-0.5 shrink-0 ${tone}`} />
      <div className="min-w-0">
        <p><strong>{check.label}</strong> <span className={`text-sm font-medium ${tone}`}>{passed ? "Passed" : pending ? "Pending" : "Failed"}</span></p>
        {check.message && <p className="text-sm text-slate-700">{check.message}</p>}
      </div>
    </li>;
  })}</ul>;
}

export function Readiness({ data }: { data: Ready }) {
  const optional = data.checks.filter((check) => check.importance === "recommended");
  const required = data.checks.filter((check) => check.importance !== "recommended");
  return <Panel title="Publication readiness">
    <h3 className="font-semibold">Mandatory requirements</h3>
    {required.length ? <ReadinessItems checks={required} /> : <p>No mandatory readiness results returned.</p>}
    {optional.length > 0 && <>
      <h3 className="font-semibold">Optional recommendations</h3>
      <p className="text-sm text-slate-600">These recommendations do not block approval.</p>
      <ReadinessItems checks={optional} />
    </>}
  </Panel>;
}
export function History({ data, onPage }: { data: HistoryData; onPage: (page: number) => void }) {
  return <Panel title="Publication history">
    {!data.history.length && <p>No publication events.</p>}
    <ul className="space-y-3">{data.history.map((item) => <li key={item.public_id} className="border-b border-slate-200 pb-2">
      <strong>{actionLabels[item.action] || item.action.replaceAll("_"," ")}</strong> · {item.actor_type} · {item.to_status.replaceAll("_"," ")}
      {item.created_at && <time className="block text-sm" dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time>}
      {item.revision_public_id && <p className="break-all text-sm">Revision {item.revision_public_id}</p>}
      {item.reason && <p className="whitespace-pre-wrap">{item.reason}</p>}
    </li>)}</ul>
    <Pagination current={data.pagination.current_page} last={data.pagination.last_page} onPage={onPage} />
  </Panel>;
}
export function Pagination({ current, last, onPage }: { current: number; last: number; onPage: (page: number) => void }) {
  return last > 1 ? <div className="flex flex-wrap items-center gap-2">
    <button className={field} disabled={current <= 1} onClick={() => onPage(current - 1)}>Previous</button>
    <span>Page {current} of {last}</span><button className={field} disabled={current >= last} onClick={() => onPage(current + 1)}>Next</button>
  </div> : null;
}

function MediaEditor({ id, site, busy, save, preview }: EditorProps & { preview: WebsiteContent }) {
  const [page, setPage] = useState(1);
  const load = useCallback(async () => {
    const { items, pagination } = await getMedia(id, { page, type: "image", is_active: true, per_page: 30 });
    return { items: z.array(mediaItem).parse(items).filter((item) => item.is_active && /^image\/(?:jpeg|png|webp|gif|avif)$/.test(item.mime_type)), pagination };
  }, [id, page]);
  const media = useRequest(load);
  const [logo, setLogo] = useState(site.website_settings?.logo_media_id || "");
  const [cover, setCover] = useState(site.website_settings?.cover_media_id || "");
  const [gallery, setGallery] = useState(site.website_settings?.gallery_media_ids || []);
  const [labels, setLabels] = useState<Record<string,string>>({});
  const options = media?.value?.items ?? [];
  const label = (id: string) => options.find((item) => item.public_id === id)?.name || labels[id] || id;

  const brandingChanged = logo !== (site.website_settings?.logo_media_id || "") || cover !== (site.website_settings?.cover_media_id || "");
  const galleryChanged = gallery.join(",") !== (site.website_settings?.gallery_media_ids ?? []).join(",");
  const selection = ([[logo, preview.branding.logo], [cover, preview.branding.cover_image]] as const).map(([selected, url]) =>
    selected ? "Image selected" : url && preview.media_assets?.[url] ? "Using eligible business default" : url ? "Business default is unavailable to the website" : "No image selected");
  return <Panel title="Branding and gallery" dirty={brandingChanged || galleryChanged || busy}>
    <p className="text-sm text-slate-600">Choose images from your business library, then save the selection. Crop and focal point controls are in Design. Add section images in Pages.</p>
    <Feedback error={media?.error ?? null} />
    {!media && <p role="status">Loading media library…</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      {[{ name: "Logo", value: logo, set: setLogo }, { name: "Cover image", value: cover, set: setCover }].map((item, index) =>
        <label key={item.name} className="grid gap-1">{item.name}
          <select className={field} value={item.value} onChange={(e) => {
            const value = e.target.value;
            setLabels({ ...labels, [value]: label(value) });
            item.set(value);
          }}>
            <option value="">Use business default</option>
            {item.value && !options.some((option) => option.public_id === item.value) && <option value={item.value}>{label(item.value)}</option>}
            {options.map((option) => <option key={option.public_id} value={option.public_id}>{option.name}</option>)}
          </select><span className="text-sm text-slate-600">{selection[index]}</span>
        </label>)}
    </div>
    <h3 className="font-semibold">Selected gallery images</h3>
    <ol className="space-y-2">{gallery.map((image, index) => <li key={image} className="flex flex-wrap items-center gap-2">
      <span>{label(image)}</span><MoveButtons items={gallery} index={index} set={setGallery} />
      <button className={field} onClick={() => setGallery(gallery.filter((item) => item !== image))}>Remove</button>
    </li>)}</ol>
    <h3 className="font-semibold">Eligible library images</h3>
    {!options.length && media?.value && <p>No eligible images on this page.</p>}
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{options.map((item) =>
      <li key={item.public_id} className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-2">
        <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded bg-slate-100 text-xs text-slate-600 [&_img]:size-full [&_img]:object-cover">
          <WebsiteMediaImage src={`/businesses/${encodeURIComponent(id)}/website/media/current/${item.public_id}`} alt={item.alt_text || item.name} />
        </div>
        <p className="break-words text-sm font-medium">{item.name}</p>
        <p className="break-words text-xs text-slate-600">{item.alt_text ? `Alt text: ${item.alt_text}` : "No alt text saved"}</p>
        <button className={field} disabled={gallery.includes(item.public_id) || gallery.length >= 50}
          onClick={() => { setLabels({ ...labels, [item.public_id]: item.name }); setGallery([...gallery, item.public_id]); }}>
          {gallery.includes(item.public_id) ? "Selected for gallery" : `Add ${item.name}`}
        </button>
      </li>)}</ul>
    {media?.value && <Pagination current={page} last={media.value.pagination.last_page} onPage={setPage} />}
    <button className={button} disabled={busy || (!brandingChanged && !galleryChanged)} onClick={() => save(async () => {
      if (brandingChanged) await siteApi.updateBranding(id, logo || null, cover || null);
      if (galleryChanged) await siteApi.updateGallery(id, gallery);
    })}>Save media selections</button>
  </Panel>;
}

function MoveButtons({ items, index, set }: { items: string[]; index: number; set: (items: string[]) => void }) {
  function move(delta: number) {
    const copy = [...items];
    [copy[index], copy[index + delta]] = [copy[index + delta], copy[index]];
    set(copy);
  }
  return <><button className={field} disabled={index === 0} onClick={() => move(-1)}>Move up</button>
    <button className={field} disabled={index === items.length - 1} onClick={() => move(1)}>Move down</button></>;
}

type EditorProps = { id: string; site: Overview; busy: boolean; save: (action: () => Promise<unknown>) => void };
function Settings({ id, site, navigation, templates, preview, busy, save, view }: EditorProps & { navigation: Nav; templates: Templates; preview: WebsiteContent; view: "design" | "navigation" }) {
  const [template, setTemplate] = useState(site.template_key);
  const [acknowledge, setAcknowledge] = useState(false);
  const [primary, setPrimary] = useState(color(preview.branding.primary_color, "#243450"));
  const [secondary, setSecondary] = useState(color(preview.branding.secondary_color, "#536781"));
  const [links, setLinks] = useState(navigation.navigation.filter((item) => !navigation.required_sections.includes(item)));
  const [target, setTarget] = useState(navigation.primary_action);
  const selected = templates.templates.find((item) => item.key === template);
  const excludes = (selected?.content_impact.excluded_offerings ?? 0) > 0;
  const sectionName = (item: string) => sections[item] || item;
  return <>
    {view === "design" && <Panel title="Template and theme" dirty={template !== site.template_key || primary !== preview.branding.primary_color || secondary !== preview.branding.secondary_color || busy}>
      <label className="grid gap-1">Compatible template
        <select className={field} value={template} onChange={(e) => { setTemplate(e.target.value); setAcknowledge(false); }}>
          {!templates.templates.some((item) => item.key === site.template_key) && <option value={site.template_key}>{site.template_name} (unavailable)</option>}
          {templates.templates.filter((item) => templateKeys.some((key) => key === item.key)).map((item) =>
            <option key={item.key} value={item.key}>{item.name}{item.key === templates.recommended_template_key ? " · Recommended" : ""}</option>)}
        </select>
      </label>
      {selected && <p>{selected.content_impact.supported_offerings} offerings supported · {selected.content_impact.excluded_offerings} excluded</p>}
      {excludes && <label className="flex gap-2"><input type="checkbox" checked={acknowledge} onChange={(e) => setAcknowledge(e.target.checked)} />
        I understand this template excludes some offerings from this website.</label>}
      <button className={button} disabled={busy || !selected || template === site.template_key || excludes && !acknowledge}
        onClick={() => save(() => siteApi.updateTemplate(id, template, acknowledge))}>Save template</button>
      <div className="flex flex-wrap gap-4">
        <label className="grid gap-1">Primary color<input className={field} type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} /></label>
        <label className="grid gap-1">Secondary color<input className={field} type="color" value={secondary} onChange={(e) => setSecondary(e.target.value)} /></label>
      </div>
      <button className={button} disabled={busy} onClick={() => save(() => siteApi.updateTheme(id, primary, secondary))}>Save theme</button>
    </Panel>}
    {view === "navigation" && <Panel title="Single-page navigation" dirty={links.join(",") !== navigation.navigation.filter((item) => !navigation.required_sections.includes(item)).join(",") || target !== navigation.primary_action || busy}>
      <p>Home and Contact are required.</p>
      <ol className="space-y-2">{links.map((item, index) => <li key={item} className="flex flex-wrap items-center gap-2">
        <span>{sectionName(item)}</span><MoveButtons items={links} index={index} set={setLinks} />
        <button className={field} onClick={() => { if (target === item) setTarget("contact"); setLinks(links.filter((link) => link !== item)); }}>Hide</button>
      </li>)}</ol>
      <div className="flex flex-wrap gap-2">{navigation.available_sections.filter((item) => !navigation.required_sections.includes(item) && !links.includes(item))
        .map((item) => <button className={field} key={item} onClick={() => setLinks([...links, item])}>Show {sectionName(item)}</button>)}</div>
      <label className="grid gap-1">Primary action
        <select className={field} value={target} onChange={(e) => setTarget(e.target.value)}>{[...links, "contact"].map((item) =>
          <option key={item} value={item}>{sectionName(item)}</option>)}</select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy} onClick={() => save(() => siteApi.updateNavigation(id, ["home", ...links, "contact"], target))}>Save navigation</button>
        <button className={field} disabled={busy} onClick={() => save(() => siteApi.resetNavigation(id))}>Reset navigation</button>
      </div>
    </Panel>}
  </>;
}

function OwnerHistory({ id, version }: { id: string; version: number }) {
  const [page, setPage] = useState(1);
  return <OwnerHistoryPage key={`${version}:${page}`} id={id} page={page} onPage={setPage} />;
}
function OwnerHistoryPage({ id, page, onPage }: { id: string; page: number; onPage: (page: number) => void }) {
  const load = useCallback((signal: AbortSignal) => siteApi.history(id, page, signal), [id, page]);
  const state = useRequest(load);
  return state?.value ? <History data={state.value} onPage={onPage} /> : <Feedback error={state?.error ?? null} />;
}
function OwnerRevision({ id, website, expected, mode }: { id: string; website: string; expected: string; mode: "submitted" | "approved" }) {
  const load = useCallback((signal: AbortSignal) => siteApi.revisions(id, signal), [id]);
  const state = useRequest(load);
  if (!state?.value) return state?.error ? <Feedback error={state.error} /> : <p role="status">Loading revision…</p>;
  const revision = mode === "submitted" ? state.value.submitted_revision : state.value.approved_revision;
  if (state.value.website_public_id !== website || revision?.public_id !== expected) return <Feedback error="This revision is no longer active. Reload website management." />;
  const snapshot = revision.snapshot;
  return <Panel title={mode === "submitted" ? "Submitted revision" : "Approved revision"}>
    <RevisionInfo revision={revision} />
    {revision.integrity_valid && snapshot?.website.public_id === website && snapshot.business.public_id === id
      ? <Preview content={snapshot} mode={mode} revisionId={revision.public_id} /> : <Feedback error="This revision could not be verified." />}
  </Panel>;
}

function OwnerWorkspace({ id, initialTab }: { id: string; initialTab: WebsiteTab }) {
  const [tab, setTab] = useState(initialTab);
  const surface = useRef<HTMLDivElement>(null);
  const hasChanges = useCallback(() => Boolean(surface.current?.querySelector("[data-unsaved=true]")), []);
  const mayLeave = useCallback(() => !hasChanges() || window.confirm("Leave without saving website changes?"), [hasChanges]);
  const maySwitchTab = useCallback((from: WebsiteTab, to: WebsiteTab) =>
    (retainsPageWorkspace(from, to) && !surface.current?.querySelector("[data-unsaved=true]:not([data-shared-edit=true])"))
      || mayLeave(), [mayLeave]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (hasChanges()) event.preventDefault(); };
    const intercept = (event: globalThis.MouseEvent) => {
      const anchor = event.target instanceof Element && event.target.closest("a[href]");
      if (anchor instanceof HTMLAnchorElement && anchor.origin === location.origin && anchor.pathname !== location.pathname
        && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !mayLeave()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const navigateHistory = () => {
      if (location.pathname !== "/dashboard/website") return;
      const next = websiteTab(new URLSearchParams(location.search).get("tab"));
      if (next === tab) return;
      if (maySwitchTab(tab, next)) setTab(next);
      else history.pushState(null, "", tabUrl(tab));
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", intercept, true);
    window.addEventListener("popstate", navigateHistory);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", intercept, true);
      window.removeEventListener("popstate", navigateHistory);
    };
  }, [hasChanges, mayLeave, maySwitchTab, tab]);

  function selectTab(event: MouseEvent<HTMLAnchorElement>, next: WebsiteTab) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (next === tab || !maySwitchTab(tab, next)) return;
    history.pushState(null, "", tabUrl(next));
    setTab(next);
  }
  function tabLink(next: WebsiteTab, label: string) {
    return <a className={field} href={tabUrl(next)} onClick={(event) => selectTab(event, next)}>{label}</a>;
  }
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [inspect, setInspect] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback((signal: AbortSignal) => Promise.all([
    siteApi.overview(id, signal), siteApi.navigation(id, signal), siteApi.templates(id, signal),
    siteApi.publication(id, signal), siteApi.readiness(id, signal), siteApi.preview(id, signal),
  ]).then((data) => ({ data, version })), [id, version]);
  const state = useRequest(load);
  async function save(action: () => Promise<unknown>) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); setNotice("Website updated."); setInspect(false); setVersion((value) => value + 1); }
    catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }
  if (!state?.value) return state?.error ? <Feedback error={state.error} /> : <p role="status">Loading your website…</p>;
  const [{ website }, navigation, templates, { publication }, { readiness }, preview] = state.value.data;
  if (website.business_public_id !== id || website.public_id !== preview.website.public_id) return <Feedback error="The server returned a different website." />;
  const editable = navigation.can_edit && website.status === "draft";
  const editor = { id, site: website, navigation, templates, preview, busy, save };
  return <div className="min-w-0 space-y-5" ref={surface}>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="break-words text-2xl font-semibold">{website.business_name} website</h1>
        <p className="text-sm text-slate-600">{website.template_name} · {website.publicly_accessible ? "Public website" : website.status.replaceAll("_", " ")}</p></div>
      <div className="flex flex-wrap gap-2">
      {preview.business.type_slug === "restaurant" &&
        preview.website.template_key === "restaurant" && (
          <Link
            className="inline-flex items-center justify-center
              rounded-lg bg-indigo-700 px-5 py-2.5
              text-sm font-semibold text-white
              hover:bg-indigo-800"
            href={`/dashboard/website/preview/${encodeURIComponent(id)}?returnTab=${tab.toLowerCase()}`}
          >
            Explore website designs
          </Link>
        )}
      <Link className={button} href="/dashboard/bookings">Bookings</Link><Link className={button} href={`/dashboard/website/preview/${encodeURIComponent(id)}?returnTab=${tab.toLowerCase()}`}>Open private preview</Link></div>
    </header>
    <nav aria-label="Website management tabs" className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-2">
      {websiteTabs.map((item) => <a key={item} href={tabUrl(item)} aria-current={tab === item ? "page" : undefined}
        onClick={(event) => selectTab(event, item)}
        className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === item ? "bg-indigo-100 text-indigo-900" : "text-slate-700 hover:bg-slate-100"}`}>{item}</a>)}
    </nav>
    <Feedback error={error} />{notice && <p role="status">{notice}</p>}
    {tab === "Overview" && <Panel title="Website overview">
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <dl className="space-y-3">
          <div><dt className="text-sm text-slate-600">Publication</dt><dd className="capitalize">{website.status.replaceAll("_", " ")} · {website.publicly_accessible ? "Publicly accessible" : "Private"}</dd></div>
          <div><dt className="text-sm text-slate-600">Website mode</dt><dd>{preview.pages ? "Multi-page" : "Single-page"}</dd></div>
          <div><dt className="text-sm text-slate-600">Readiness</dt><dd>{readiness.checks.filter((check) => check.passed === true).length} of {readiness.checks.length} checks passed</dd></div>
          <DomainOverview business={id} />
        </dl>
        <div className="overflow-hidden rounded-lg border border-slate-200" aria-label="Miniature website preview">
          <div inert className="max-h-64 overflow-hidden"><WebsiteRenderer mode="editable" content={preview} miniature /></div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {editable && <>{tabLink("Design", "Edit website")}{tabLink("Pages", "Manage pages")}</>}
        {tabLink("Domains", "Manage domains")}{publication.can_view_history && tabLink("Publication", "Manage publication")}
      </div>
    </Panel>}
    {tab === "Domains" && <Domains key={id} business={id} />}
    {tab === "Design" && (editable ? <><Designer key={version} id={id} content={preview} /><Settings {...editor} view="design" /></>
      : <Panel title="Website design"><p>Design editing is available while the website is in an editable draft.</p></Panel>)}
    {(tab === "Pages" || tab === "Navigation") && (editable ? <>
      <PageManager id={id} content={preview} view={tab === "Pages" ? "pages" : "navigation"} refresh={() => setVersion((value) => value + 1)} />
      {tab === "Navigation" && !preview.pages && <Settings {...editor} view="navigation" />}
    </> : <Panel title={tab}><p>Page and navigation editing requires an editable draft.</p></Panel>)}
    {tab === "Media" && (editable ? <MediaEditor {...editor} /> : <Panel title="Website media"><p>Media selection requires an editable draft.</p></Panel>)}
    {tab === "SEO" && <SeoDashboard business={id} />}
    {tab === "Publication" && <>
    <Panel title="Publication">
      {!publication.launch_enabled && <p>Public website launch is disabled. Your website can be prepared and submitted for review.</p>}
      {publication.submitted_revision_public_id && <p className="break-all">Submitted revision {publication.submitted_revision_public_id}</p>}
      {publication.approved_revision_public_id && <p className="break-all">Approved revision {publication.approved_revision_public_id}</p>}
      {publication.can_view_history && (publication.submitted_revision_public_id || publication.approved_revision_public_id) &&
        <button className={field} aria-expanded={inspect} onClick={() => setInspect(!inspect)}>{inspect ? "Close revision preview" : "Inspect revision"}</button>}
      <ul className="flex flex-wrap gap-3">{publication.owner_actions.map((item) => <li key={item.action}>
        <button className={button} disabled={busy || !item.requirements_met || !item.endpoint_enabled} onClick={() => void save(() => siteApi.ownerAction(id, item.action))}>
          {actionLabels[item.action]}</button>
        {item.blockers.length > 0 && <p className="mt-1 text-sm">{item.blockers.map((s) => s.replaceAll("_"," ")).join(", ")}</p>}
      </li>)}</ul>
    </Panel>
    {inspect && publication.can_view_history && (publication.submitted_revision_public_id || publication.approved_revision_public_id) && <OwnerRevision
      id={id} website={website.public_id} mode={publication.submitted_revision_public_id ? "submitted" : "approved"}
      expected={publication.submitted_revision_public_id || publication.approved_revision_public_id!} />}
    <Readiness data={readiness} />
    {publication.can_view_history && <OwnerHistory id={id} version={version} />}
    </>}
  </div>;
}

export function OwnerSites({ initialTab }: { initialTab: WebsiteTab }) {
  const { selectedBusinessId, isLoading, error } = useBusinessWorkspace();
  if (isLoading) return <p role="status">Loading your businesses…</p>;
  if (error) return <Feedback error={error} />;
  return selectedBusinessId ? <OwnerWorkspace key={selectedBusinessId} id={selectedBusinessId} initialTab={initialTab} /> : <p>Select a business to manage its website.</p>;
}

export function OwnerPreview({ id, initialPath, returnTab }: { id: string; initialPath: string; returnTab: WebsiteTab }) {
  const [refresh, setRefresh] = useState(0);
  const load = useCallback(async (signal: AbortSignal) => ({ content: await siteApi.preview(id, signal), refresh }), [id, refresh]);
  const state = useRequest(load);
  return <div className="space-y-3">
    <div className="flex gap-2"><Link className={field} href={tabUrl(returnTab)}>Return to website editor</Link>
      <button className={field} onClick={() => setRefresh((value) => value + 1)}>Refresh content</button></div>
    {state?.value ? <Preview content={state.value.content} mode="editable" initialPath={initialPath} /> : state?.error ? <Feedback error={state.error} /> : <p role="status">Loading private preview…</p>}
  </div>;
}
