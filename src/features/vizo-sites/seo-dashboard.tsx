"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { api } from "@/lib/api";
import { errorMessage } from "./api";
import { SeoGoogle } from "./seo-google";
import { SeoBing } from "./seo-bing";
import { SeoTechnical } from "./seo-technical";
import { SeoIntelligence } from "./seo-intelligence";
import { SeoHistory } from "./seo-history";
import { SeoGrowth } from "./seo-growth";
import { seoFields, type SeoSettings } from "./seo-contract";
import { button, field, Feedback, Panel, useRequest } from "./ui";

import {
  seoAuditResponse as audit,
  seoDashboardResponse as response,
} from "./seo-dashboard-contract";

const subsections = ["Overview", "Page SEO", "Technical SEO", "Structured Data", "AI Discoverability", "Indexing", "Recommendations", "Visibility History"] as const;
const slug = (value: string) => value.toLowerCase().replaceAll(" ", "-");
type Section = typeof subsections[number];
type Fields = z.infer<typeof seoFields>;

export function SeoDashboard({ business }: { business: string }) {
  const endpoint = `/businesses/${encodeURIComponent(business)}/website/seo`;
  const load = useCallback(async (signal: AbortSignal) =>
    response.parse((await api.get(endpoint, { signal })).data), [endpoint]);
  const result = useRequest(load);
  if (!result?.value) return <Panel title="SEO">{result?.error ? <Feedback error={result.error} /> : <p role="status">Loading SEO settings…</p>}</Panel>;

  return <SeoWorkspace key={endpoint} business={business} endpoint={endpoint} initial={result.value} />;
}

function sectionFromUrl(): Section {
  const value = typeof window === "undefined" ? null : new URLSearchParams(location.search).get("seo");
  return subsections.find((section) => slug(section) === value) ?? "Overview";
}

function SeoWorkspace({ business, endpoint, initial }: { business: string; endpoint: string; initial: z.infer<typeof response> }) {
  const [data, setData] = useState(initial);
  const [section, setSection] = useState<Section>(sectionFromUrl);
  const [path, setPath] = useState("/");
  const [settings, setSettings] = useState<SeoSettings>(() => initial.settings ?? { version: 1, defaults: {}, pages: {} });
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const read = () => setSection(sectionFromUrl());
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const pageSettings = Array.isArray(settings.pages) ? {} : settings.pages;
  const fields: Fields = path === "/" ? settings.defaults : pageSettings[path] ?? {};
  function edit(update: Partial<Fields>) {
    setSettings({ ...settings, ...(path === "/" ? { defaults: { ...fields, ...update } }
      : { pages: { ...pageSettings, [path]: { ...fields, ...update } } }) });
    setDirty(true);
  }
  async function refreshProviders() {
    const updated = response.parse(
      (await api.get(endpoint)).data
    );

    setData((current) => ({
      ...current,
      providers: updated.providers,
      technical: updated.technical,
      visibility_evidence: updated.visibility_evidence,
      competitor_evidence: updated.competitor_evidence,
      citation_evidence: updated.citation_evidence,
      growth_recommendations: updated.growth_recommendations,
      visibility: updated.visibility,
      citations: updated.citations,
      launch_enabled: updated.launch_enabled,
      publicly_accessible: updated.publicly_accessible,
      indexnow_history: updated.indexnow_history,
    }));
  }

  async function submit(action: "save" | "audit") {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      if (action === "save") {
        const updated = response.parse((await api.patch(endpoint, { revision: data.revision, settings })).data);
        setData(updated);
        setSettings(updated.settings ?? {
          version: 1,
          defaults: {},
          pages: {},
        });
        setDirty(false);
        setNotice("Draft SEO settings saved.");
      } else {
        const result = audit.parse((await api.post(`${endpoint}/audit`)).data);
        setData({ ...data, audit: result });
        setNotice("Draft readiness audit completed.");
      }
    } catch (failure) {
      setError(errorMessage(failure));
    } finally { setBusy(false); }
  }

  return <div data-unsaved={dirty || busy || undefined} className="space-y-4">
    <nav aria-label="SEO sections" className="flex flex-wrap gap-2">
      {subsections.map((entry) => <button key={entry} type="button" className={entry === section ? button : field}
        aria-current={entry === section ? "page" : undefined} onClick={() => {
          const url = new URL(location.href);
          url.searchParams.set("seo", slug(entry));
          history.pushState(null, "", url);
          setSection(entry);
        }}>{entry}</button>)}
    </nav>
    <Feedback error={error} />
    {notice && <p role="status">{notice}</p>}
    {section === "Overview" && <Panel title="SEO & AI discoverability">
      <p className="text-sm text-slate-600">
        Prepare your website for discovery by search engines and AI services.
        Readiness scores are configuration assessments, not search rankings.
      </p>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt>Draft readiness score</dt><dd className="font-semibold">{data.audit?.score ?? "Not measured"}{data.audit?.score != null && "/100"}</dd></div>
        <div><dt>Public hosting</dt><dd>{!data.launch_enabled ? "Launch disabled" : data.publicly_accessible ? "Publicly accessible" : "Private"}</dd></div>
        <div><dt>Audit coverage</dt><dd>{data.audit ? `${data.audit.measured} of ${data.audit.checks.length} checks measured` : "Not measured"}</dd></div>
        <div><dt>Last audit</dt><dd>{data.audit ? new Date(data.audit.created_at).toLocaleString() : "No audit recorded"}</dd></div>
      </dl>
      {data.audit && <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(["pass", "warning", "fail", "not_measured"] as const).map((status) =>
            <div key={status} className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs font-medium capitalize text-slate-600">
                {status.replaceAll("_", " ")}
              </p>
              <p className="mt-1 text-2xl font-semibold">
                {data.audit?.checks.filter((check) => check.status === status).length}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">
            Measurement coverage: {data.audit.measurement_coverage ??
              Math.round(100 * data.audit.measured / Math.max(1, data.audit.checks.length))}%
          </p>

          <progress
            className="h-2 w-full"
            max={100}
            value={data.audit.measurement_coverage ??
              Math.round(100 * data.audit.measured / Math.max(1, data.audit.checks.length))}
          />

          <p className="text-xs text-slate-600">
            Coverage describes how many checks were measured.
            Live indexing, search rankings and AI mentions are separate measurements.
          </p>
        </div>

        <p className="text-xs text-slate-600">
          This is a recorded audit. Run it again after changing your website.
        </p>
      </div>}

      {data.can_edit && <button className={button} disabled={busy || dirty}
        onClick={() => void submit("audit")}>
        {busy ? "Processing…" : "Run draft readiness audit"}
      </button>}
    </Panel>}
    {section === "Page SEO" && <Panel title="Page SEO">
      <p className="text-sm text-slate-600">These settings apply to the editable draft. They require an approved revision before they appear publicly.</p>
      <label className="grid gap-1">Page<select className={field} value={path} onChange={(event) => setPath(event.target.value)}>
        {Object.entries(data.pages).map(([url, page]) => <option value={url} key={url}>{page.title} · {url}</option>)}
      </select></label>
      <fieldset disabled={!data.can_edit || busy} className="grid gap-3">
        {(["title", "description", "social_title", "social_description"] as const).map((fieldName) =>
          <label key={fieldName} className="grid gap-1 text-sm font-medium">
            {{ title: "SEO title", description: "Meta description", social_title: "Social title", social_description: "Social description" }[fieldName]}
            <input maxLength={320} className={field} value={fields[fieldName] ?? ""} onChange={(event) => edit({ [fieldName]: event.target.value })} />
          </label>)}
        <label className="grid gap-1">Sharing image<select className={field} value={fields.social_image ?? "default"} onChange={(event) => {
          const choice = event.target.value;
          edit({ social_image: choice === "cover" || choice === "logo" || choice === "none" ? choice : null });
        }}><option value="default">Use default</option><option value="cover">Verified cover image</option><option value="logo">Verified logo</option>
          <option value="none">No sharing image</option></select></label>
        <label><input type="checkbox" checked={fields.noindex ?? false} onChange={(event) => edit({ noindex: event.target.checked })} /> Request no indexing</label>
      </fieldset>
      <div className="space-y-1 rounded-lg bg-slate-50 p-4">
        <h3 className="text-sm font-semibold">Search appearance preview</h3>
        <p className="break-words text-lg text-indigo-800">{fields.title || data.pages[path]?.seo_title || (path === "/" ? data.business_name : `${data.pages[path]?.title} — ${data.business_name}`)}</p>
        <p className="break-words text-sm text-slate-700">{fields.description || data.pages[path]?.seo_description || data.pages[path]?.description || (path === "/" ? data.description : null) || "No description available"}</p>
      </div>
    </Panel>}
    {section === "Technical SEO" && <Panel title="Technical SEO">
      <SeoTechnical technical={data.technical} />

      <div className="border-t border-slate-200 pt-4">
        <h3 className="font-semibold">
          Technical readiness checks
        </h3>
      </div>
      <p>These checks describe the draft. Live HTTP and mobile measurements have separate evidence requirements.</p>
      <ul className="space-y-2 text-sm">{data.audit?.checks.map((check, index) => <li key={index}>
        {check.label}{check.path && ` · ${check.path}`} <strong className="capitalize">{check.status.replaceAll("_", " ")}</strong>
      </li>) ?? <li>No readiness audit recorded.</li>}</ul>
      <div className="space-y-1 border-t border-slate-200 pt-4">
        <h3 className="font-semibold">
          Search and AI crawler preferences
        </h3>

        <p className="text-sm text-slate-600">
          These preferences apply to the editable website draft
          and require an approved revision before publication.
          Crawlers may not all follow the same directives.
        </p>
      </div>

      <fieldset disabled={!data.can_edit || busy} className="grid gap-2">
        {(["search_crawlers", "ai_search", "ai_training"] as const).map((key) => <label key={key}>
          <input type="checkbox" checked={settings[key] ?? key !== "ai_training"} onChange={(event) => {
            setSettings({ ...settings, [key]: event.target.checked }); setDirty(true);
          }} /> {{ search_crawlers: "Allow Googlebot and Bingbot", ai_search: "Allow OAI-SearchBot for search", ai_training: "Allow GPTBot training crawling" }[key]}
        </label>)}
      </fieldset>
    </Panel>}
    {section === "Structured Data" && <Panel title="Structured data">
      <SeoTechnical
        technical={data.technical}
        structuredOnly
      />
    </Panel>}
    {section === "AI Discoverability" && <Panel title="AI discoverability">
      <SeoIntelligence
        business={business}
        key={business}
        visibility={data.visibility_evidence}
        competitors={data.competitor_evidence}
        citations={data.citation_evidence}
        locked={dirty || busy}
        onRefresh={refreshProviders}
      />
    </Panel>}

    {section === "Indexing" && <Panel title="Search engines & indexing">
      <p className="text-sm text-slate-600">
        Connect verified website properties and review real submission records.
        A successful submission does not guarantee indexing.
      </p>

      {!data.publicly_accessible && <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
        Your hosted website is not publicly accessible.
        Live performance and sitemap submissions require an eligible published website.
      </p>}

      <SeoGoogle
        key={business}
        business={business}
        endpoint={endpoint}
        google={data.providers.google}
        locked={dirty || busy}
        onRefresh={refreshProviders}
      />

      <SeoBing
        key={business}
        endpoint={endpoint}
        bing={data.providers.bing}
        locked={dirty || busy}
        onRefresh={refreshProviders}
      />

      <div className="grid gap-3">
        <section className="space-y-2 rounded-lg border border-slate-200 p-4">
          <h3 className="font-semibold">IndexNow</h3>
          <p className="text-sm font-medium capitalize">
            {data.providers.indexnow.state}
          </p>
          <p className="text-xs text-slate-600">
            Eligible website URL changes are submitted automatically when enabled.
          </p>
        </section>
      </div>

      <h3 className="font-semibold">Recent IndexNow submissions</h3>

      {data.indexnow_history.length === 0
        ? <p className="text-sm text-slate-600">
            No hosted IndexNow submissions have been recorded.
          </p>
        : <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="border-b bg-slate-50">
                <tr>
                  <th className="p-3">Status</th>
                  <th className="p-3">HTTP response</th>
                  <th className="p-3">Trigger</th>
                  <th className="p-3">Completed</th>
                </tr>
              </thead>

              <tbody>
                {data.indexnow_history.map((item) =>
                  <tr key={item.public_id} className="border-b border-slate-200">
                    <td className="p-3 capitalize">{item.status.replaceAll("_", " ")}</td>
                    <td className="p-3">{item.http_status ?? "Unavailable"}</td>
                    <td className="p-3">{item.trigger || "Unavailable"}</td>
                    <td className="p-3">{item.completed_at
                      ? new Date(item.completed_at).toLocaleString()
                      : "Not completed"}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>}

      <p className="text-xs text-slate-600">
        Submission records show delivery attempts, not confirmed search engine index coverage.
      </p>
    </Panel>}
    {section === "Visibility History" && <SeoHistory business={business} />}
    {section === "Recommendations" && <Panel title="SEO & visibility recommendations">

      <SeoGrowth
        business={business}
        key={business}
        growth={data.growth_recommendations}
        locked={dirty || busy}
        onRefresh={refreshProviders}
      />

      <div className="space-y-2 border-t border-slate-200 pt-5">

        <h3 className="text-lg font-semibold">
          Website readiness recommendations
        </h3>

      </div>
      <p className="text-sm text-slate-600">
        These recommendations come from recorded website configuration checks.
        They do not guarantee higher search rankings or AI mentions.
      </p>

      {!data.audit ? <p>Complete a draft readiness audit to see recommendations.</p> :
        (() => {
          const recommendations = data.audit.recommendations ??
            data.audit.checks
              .filter((check) => check.status === "warning" || check.status === "fail")
              .map((check) => ({
                key: check.key,
                title: check.label,
                priority: check.status === "fail" ? "high" : "medium",
                message: "Review the recorded configuration issue.",
                action: check.action,
                path: check.path,
                evidence: check.evidence,
              }));

          if (!recommendations.length) return <p className="text-sm">
            No configuration warnings were recorded in the last audit.
            Live search performance remains a separate measurement.
          </p>;

          return <div className="space-y-3">
            {[...recommendations]
              .sort((first, second) =>
                Number(second.priority === "high") - Number(first.priority === "high"))
              .map((item, index) =>
                <article key={`${item.key}-${item.path ?? ""}-${index}`}
                  className="space-y-2 rounded-lg border border-slate-200 p-4">

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{item.title}</h3>
                    <span className="text-xs font-medium capitalize">
                      {item.priority} priority
                    </span>
                  </div>

                  <p className="text-sm">{item.message}</p>

                  {item.path && <p className="break-all text-xs text-slate-600">
                    Page: {item.path}
                  </p>}

                  <p className="text-xs text-slate-600">
                    Evidence: recorded draft configuration audit
                  </p>

                  <button className={field}
                    disabled={dirty || busy}
                    onClick={() => {
                      if (item.action === "seo") {
                        if (item.path && Object.hasOwn(data.pages, item.path)) {
                          setPath(item.path);
                        }
                        const url = new URL(location.href);
                        url.searchParams.set("seo", "page-seo");
                        history.pushState(null, "", url);
                        setSection("Page SEO");
                        return;
                      }

                      const url = new URL(location.href);
                      url.searchParams.set("tab", item.action);
                      url.searchParams.delete("seo");
                      location.assign(url.toString());
                    }}>
                    {item.action === "seo" ? "Review page SEO" : `Review ${item.action}`}
                  </button>
                </article>
              )}
          </div>;
        })()}
    </Panel>}
    {dirty && <div className="flex items-center gap-3"><button className={button} disabled={!data.can_edit || busy} onClick={() => void submit("save")}>Save SEO settings</button><span>Unsaved changes</span></div>}
  </div>;
}
