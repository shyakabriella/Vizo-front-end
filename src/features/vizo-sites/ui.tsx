"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { errorMessage, type Revision } from "./api";
import type { WebsiteContent } from "./content";
import { WebsiteRenderer } from "./renderer";

export const button = "inline-flex min-h-10 items-center rounded-md bg-indigo-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50";
export const field = "min-h-10 rounded-md border border-slate-400 bg-white px-3 py-2 text-sm";
export function Panel({ title, children, dirty, shared }: { title: string; children: ReactNode; dirty?: boolean; shared?: boolean }) {
  return <section data-unsaved={dirty || undefined} data-shared-edit={shared || undefined} className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 sm:p-6"><h2 className="text-xl font-semibold">{title}</h2>{children}</section>;
}
export function Feedback({ error }: { error: string | null }) {
  return error ? <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-red-900">{error}</p> : null;
}
export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ load: typeof load; value?: T; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (value) => { if (!controller.signal.aborted) setState({ load, value }); },
      (error: unknown) => { if (!controller.signal.aborted) setState({ load, error: errorMessage(error) }); });
    return () => controller.abort();
  }, [load]);
  return state?.load === load ? state : undefined;
}
export function RevisionInfo({ revision }: { revision: Revision }) {
  return <dl className="grid gap-1 break-words text-sm">
    <div><dt className="inline font-semibold">Revision </dt><dd className="inline">{revision.public_id} · version {revision.version_number}</dd></div>
    <div><dt className="inline font-semibold">Submitted </dt><dd className="inline">{revision.submitted_at ? new Date(revision.submitted_at).toLocaleString() : "Unavailable"}</dd></div>
    <div><dt className="inline font-semibold">Integrity </dt><dd className="inline">{revision.integrity_valid ? "Verified" : "Failed"}</dd></div>
    <div><dt className="inline font-semibold">Current content </dt><dd className="inline">{revision.current_content_changed === true ? "Changed since submission" : revision.current_content_changed === false ? "Matches the revision" : "Unavailable"}</dd></div>
  </dl>;
}
export function Preview({ content, mode, revisionId, selectedPath, onPage, initialPath }: { content: WebsiteContent; mode: "editable" | "submitted" | "approved"; revisionId?: string; selectedPath?: string; onPage?: (path: string) => void; initialPath?: string }) {
  const [width, setWidth] = useState("100%");
  const [path, setPath] = useState(initialPath ?? "/");
  useEffect(() => {
    if (initialPath === undefined) return;
    const restore = () => setPath(new URLSearchParams(location.search).get("page") ?? "/");
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [initialPath]);
  function navigate(destination: string) {
    if (onPage) { onPage(destination); return; }
    setPath(destination);
    if (initialPath !== undefined) {
      const url = new URL(location.href);
      url.searchParams.set("page", destination);
      if (revisionId) url.searchParams.set("revision", revisionId);
      history.pushState(null, "", url);
    }
  }
  const [error, setError] = useState("");
  const surface = useRef<HTMLDivElement>(null);
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      <strong>Private {mode} preview{content.website.status ? ` · ${content.website.status.replaceAll("_"," ")}` : ""}</strong>
      {[["Desktop","100%"],["Tablet","768px"],["Mobile","390px"]].map(([label, size]) =>
        <button key={size} type="button" className={field} aria-pressed={width === size} onClick={() => setWidth(size)}>{label}</button>)}
      {content.pages && <label>Preview page <select className={field}
        value={selectedPath ?? path} onChange={(event) => navigate(event.target.value)}>
        <optgroup label="Pages">{content.pages.pages.filter((entry) => !entry.archived).map((entry) =>
          <option key={entry.id} value={entry.path}>{entry.title} · {entry.path}</option>)}</optgroup>
        <optgroup label="Offering details">{Object.keys(content.pages.offering_routes).map((route) =>
          <option key={route} value={route}>{route}</option>)}</optgroup>
      </select></label>}
      <button type="button" className={field} onClick={() => {
        if (!surface.current?.requestFullscreen) { setError("Full screen is unavailable in this browser."); return; }
        void surface.current.requestFullscreen().catch(() => setError("Full screen is unavailable in this browser."));
      }}>Full screen</button>
    </div>
    {error && <Feedback error={error} />}
    {mode !== "editable" && <p className="text-sm text-slate-700">{content.verified_media ? "Verified revision images are displayed while their source media remains eligible." : "This revision contains no verified image versions."}</p>}
    <div ref={surface} className="bg-slate-200 p-1 overflow-auto">
      <div className="mx-auto max-w-full border border-slate-300" style={{ width }}><WebsiteRenderer content={content} mode={mode} revisionId={revisionId} selectedPath={selectedPath ?? path} onPage={navigate} addressable={initialPath !== undefined} /></div>
    </div>
  </div>;
}
