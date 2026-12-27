"use client";

import { useCallback, useRef, useState } from "react";
import { getMedia } from "@/services/media.service";
import { errorMessage, siteApi } from "./api";
import type { WebsiteContent } from "./content";
import { label } from "./design-contract";
import type { MenuItem, PageSection, PageWorkspace, WebsitePage } from "./pages-contract";
import { button, Feedback, field, Panel, Preview, useRequest } from "./ui";

const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function newId() {
  const values = crypto.getRandomValues(new Uint8Array(25));
  return "0" + Array.from(values, (value) => alphabet[value & 31]).join("");
}
function move<T>(items: T[], index: number, step: number) {
  const result = items.slice();
  [result[index], result[index + step]] = [result[index + step], result[index]];
  return result;
}
function Order({ index, total, onMove }: { index: number; total: number; onMove: (step: number) => void }) {
  return <div className="flex flex-wrap gap-2">
    <button type="button" className={field} disabled={index === 0} onClick={() => onMove(-1)}>Move up</button>
    <button type="button" className={field} disabled={index + 1 >= total} onClick={() => onMove(1)}>Move down</button>
  </div>;
}

export function PageManager({ id, content, refresh, view }: { id: string; content: WebsiteContent; refresh: () => void; view: "pages" | "navigation" }) {
  const load = useCallback((signal: AbortSignal) => siteApi.pages(id, signal), [id]);
  const result = useRequest(load);
  if (!result?.value) return result?.error ? <Feedback error={result.error} /> : <p role="status">Loading pages…</p>;
  return <Workspace id={id} content={content} initial={result.value} refresh={refresh} view={view} />;
}

function Workspace({ id, content, initial, refresh, view }: { id: string; content: WebsiteContent; initial: PageWorkspace; refresh: () => void; view: "pages" | "navigation" }) {
  const [state, setState] = useState(initial);
  const [base, setBase] = useState(initial);
  const [pageId, setPageId] = useState(initial.pages[0]?.id ?? "");
  const [previewPath, setPreviewPath] = useState("/");
  const [sectionType, setSectionType] = useState("text");
  const [menu, setMenu] = useState<"header" | "footer">("header");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [libraryPage, setLibraryPage] = useState(0);
  const mediaLoad = useCallback(() => libraryPage
    ? getMedia(id, { page: libraryPage, type: "image", is_active: true, per_page: 24 })
    : Promise.resolve(null), [id, libraryPage]);
  const media = useRequest(mediaLoad);
  const mediaItems = media?.value?.items ?? [];
  const dirty = state !== base;
  const page = state.pages.find((entry) => entry.id === pageId);
  const active = state.pages.filter((entry) => !entry.archived);
  const enabled = state.can_convert && !busy;
  function select(entry: WebsitePage) { setPageId(entry.id); setPreviewPath(entry.path); }
  function update(patch: Partial<WebsitePage>) {
    setState((current) => ({ ...current, pages: current.pages.map((item) => item.id === pageId ? { ...item, ...patch } : item) }));
  }
  async function commit(operation: () => Promise<PageWorkspace>) {
    if (saving.current) return;
    saving.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const updated = await operation();
      setState(updated); setBase(updated); setNotice("Website pages saved.");
      refresh();
    }
    catch (failure) { setError(errorMessage(failure)); }
    finally { saving.current = false; setBusy(false); }
  }
  function add(copy?: WebsitePage) {
    const next: WebsitePage = {
      id: newId(), type: "custom", required: false, archived: false, show_in_navigation: true,
      title: copy ? `${copy.title.slice(0, 94)} copy` : "New page",
      path: `/page-${newId().toLowerCase().slice(-10)}`,
      sections: copy ? copy.sections.map((entry) => ({ ...entry, id: newId() })) : [],
      description: copy?.description, appearance: copy?.appearance,
    };
    setState((current) => ({ ...current, pages: [...current.pages, next] })); select(next);
  }
  function changeSection(index: number, patch: Partial<PageSection>) {
    update({ sections: page?.sections.map((entry, position) => position === index ? { ...entry, ...patch } : entry) ?? [] });
  }
  function toggleArchive(entry: WebsitePage) {
    if (!entry.archived && !window.confirm("Archive this page and remove its menu links?")) return;
    function prune(items: MenuItem[]): MenuItem[] {
      return items.filter((item) => item.page_id !== entry.id).flatMap((item) => {
        if (!item.children?.length) return [item];
        const children = prune(item.children);
        return children.length ? [{ ...item, children }] : [];
      });
    }
    setState((current) => ({ ...current,
      header: entry.archived ? current.header : prune(current.header),
      footer: entry.archived ? current.footer : prune(current.footer),
      pages: current.pages.map((other) => ({ ...other, archived: other.id === entry.id ? !other.archived : other.archived,
        sections: other.sections.map((section) => !entry.archived && section.target === entry.id ? { ...section, target: null } : section) })),
    }));
    if (!entry.archived) setPreviewPath("/");
  }

  const mediaAssets = { ...content.media_assets };
  const rendered = active.map((entry) => ({ ...entry, path: entry.path.toLowerCase().replace(/\/$/, "") || "/",
    sections: entry.sections.map((section) => {
      const selected = mediaItems.find((item) => item.public_id === section.image_id);
      const old = content.pages?.pages.flatMap((item) => item.sections).find((item) => item.image_id === section.image_id);
      const url = section.image_id ? selected?.url || old?.image_url : undefined;
      if (url && section.image_id) mediaAssets[url] = section.image_id;
      return { ...section, image_url: url };
    }),
  }));
  const preview: WebsiteContent = { ...content, media_assets: mediaAssets, pages: {
    schema_version: 1, mode: "multi-page", pages: rendered, header: state.header, footer: state.footer,
    offering_routes: state.offering_routes, redirects: state.redirects,
  } };

  return <Panel title={view === "pages" ? "Pages" : "Header and footer menus"} dirty={dirty || busy} shared>
    <div className="flex flex-wrap items-center gap-3">
      <strong>{state.mode === "multi-page" ? "Multi-page website" : "Single-page website"}</strong>
      <span role="status">{notice || (dirty ? "Unsaved page changes" : "")}</span>
      {view === "pages" && state.can_convert && <button type="button" className={field} disabled={!enabled || dirty} onClick={() => {
        const toSingle = state.mode === "multi-page";
        if (window.confirm(toSingle ? "Use the single-page layout? Your custom pages and menus will be retained." : "Use the proposed pages and generate header and footer menus?")) {
          void commit(() => siteApi.convertPages(id, base.revision, toSingle ? "single-page" : "multi-page"));
        }
      }}>{state.mode === "multi-page" ? "Switch to single-page" : "Switch to multi-page"}</button>}
      {state.mode === "multi-page" && state.can_convert && <>
        <button type="button" className={button} disabled={!enabled || !dirty} onClick={() => void commit(() => {
          const { pages, header, footer } = state;
          return siteApi.savePages(id, { revision: base.revision, pages, header, footer });
        })}>Save pages and menus</button>
        <button type="button" className={field} disabled={!enabled || !dirty} onClick={() => {
          if (window.confirm("Discard your unsaved page and menu changes?")) setState(base);
        }}>Discard changes</button>
      </>}
    </div>
    <Feedback error={error} />
    {state.mode === "single-page" ? view === "navigation" ? <p>Header and footer menus are available in multi-page mode.</p> : <ul className="list-disc pl-5">{state.proposed_pages.map((entry) =>
      <li key={entry.path}>{entry.title} <code>{entry.path}</code></li>)}</ul> : <>
      {view === "pages" && <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(19rem,1fr)_minmax(0,2fr)]">
        <fieldset disabled={!enabled} className="min-w-0 space-y-3">
          <legend className="font-semibold">Page editor</legend>
          <div className="flex flex-wrap gap-2">
            <label>Page <select className={field} value={pageId} onChange={(event) => {
              const selected = state.pages.find((entry) => entry.id === event.target.value);
              if (selected) select(selected);
            }}>{!page && <option value="">Select a page</option>}{state.pages.map((entry) =>
              <option key={entry.id} value={entry.id}>{entry.title} · {entry.path}{entry.archived ? " · Archived" : ""}</option>)}</select></label>
            <button type="button" className={field} disabled={state.pages.length >= 30} onClick={() => add()}>Add page</button>
          </div>
          {page && <>
            <p>{label(page.type)} · {page.sections.length} sections{page.required ? " · Required" : ""}</p>
            <Order index={state.pages.indexOf(page)} total={state.pages.length} onMove={(step) =>
              setState({ ...state, pages: move(state.pages, state.pages.indexOf(page), step) })} />
            <label className="grid gap-1">Page title<input className={field} maxLength={100} value={page.title} onChange={(e) => update({ title: e.target.value })} /></label>
            <label className="grid gap-1">Page path<input className={field} disabled={page.required} value={page.path} maxLength={102}
              onChange={(e) => { update({ path: e.target.value }); setPreviewPath(e.target.value.toLowerCase().replace(/\/$/, "") || "/"); }} /></label>
            <label className="grid gap-1">Page description<textarea className={field} maxLength={500} value={page.description ?? ""} onChange={(e) => update({ description: e.target.value })} /></label>
            <details><summary>Page metadata</summary>
              <label className="grid gap-1">SEO title<input className={field} maxLength={100} value={page.seo_title ?? ""} onChange={(e) => update({ seo_title: e.target.value })} /></label>
              <label className="grid gap-1">SEO description<textarea className={field} maxLength={180} value={page.seo_description ?? ""} onChange={(e) => update({ seo_description: e.target.value })} /></label>
            </details>
            <label><input type="checkbox" disabled={page.required} checked={page.show_in_navigation}
              onChange={(e) => update({ show_in_navigation: e.target.checked })} /> Show in navigation</label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={field} disabled={state.pages.length >= 30} onClick={() => add(page)}>Duplicate page</button>
              {!page.required && <button type="button" className={field} onClick={() => toggleArchive(page)}>{page.archived ? "Restore page" : "Archive page"}</button>}
            </div>
            <details><summary>Page appearance</summary>{Object.entries(state.appearance_options).map(([key, options]) =>
              <label key={key} className="grid gap-1">{label(key)}<select className={field}
                value={page.appearance?.[key as keyof NonNullable<WebsitePage["appearance"]>] ?? ""}
                onChange={(e) => update({ appearance: { ...page.appearance, [key]: e.target.value || undefined } })}>
                <option value="">Inherit website design</option>{options.map((option) => <option key={option}>{option}</option>)}
              </select></label>)}</details>
            <h3 className="font-semibold">Sections</h3>
            {page.sections.map((section, index) => <details className="space-y-2 rounded border p-2" key={section.id}>
              <summary>{section.title || label(section.type)}</summary>
              <Order index={index} total={page.sections.length} onMove={(step) => update({ sections: move(page.sections, index, step) })} />
              <label className="grid gap-1">Section heading<input className={field} maxLength={120} value={section.title ?? ""} onChange={(e) => changeSection(index, { title: e.target.value })} /></label>
              <label className="grid gap-1">Section text<textarea className={field} maxLength={3000} value={section.text ?? ""} onChange={(e) => changeSection(index, { text: e.target.value })} /></label>
              {["home", "image", "image-text"].includes(section.type) && <>
                {!libraryPage && <button type="button" className={field} onClick={() => setLibraryPage(1)}>Load business images</button>}
                {libraryPage > 0 && <><Feedback error={media?.error ?? null} />
                  <label className="grid gap-1">Section image<select className={field} value={section.image_id ?? ""}
                    onChange={(e) => changeSection(index, { image_id: e.target.value || null })}>
                    <option value="">No selected image</option>
                    {section.image_id && !mediaItems.some((item) => item.public_id === section.image_id) && <option value={section.image_id}>Selected image</option>}
                    {mediaItems.map((item) => <option key={item.public_id} value={item.public_id}>{item.name || item.public_id}</option>)}
                  </select></label>
                  <button type="button" className={field} disabled={libraryPage <= 1} onClick={() => setLibraryPage(libraryPage - 1)}>Previous images</button>
                  <button type="button" className={field} disabled={libraryPage >= (media?.value?.pagination.last_page ?? 0)} onClick={() => setLibraryPage(libraryPage + 1)}>Next images</button>
                </>}
                <label className="grid gap-1">Alternative text<input className={field} maxLength={200} value={section.alt ?? ""} onChange={(e) => changeSection(index, { alt: e.target.value })} /></label>
              </>}
              {section.type === "cta" && <label className="grid gap-1">Destination<select className={field} value={section.target ?? ""}
                onChange={(e) => changeSection(index, { target: e.target.value || null })}>
                <option value="">Contact page</option>{active.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>}
              <label><input type="checkbox" checked={section.visible} onChange={(e) => changeSection(index, { visible: e.target.checked })} /> Visible</label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={field} disabled={page.sections.length >= 20} onClick={() => update({ sections: [...page.sections, { ...section, id: newId() }] })}>Duplicate section</button>
                <button type="button" className={field} onClick={() => update({ sections: page.sections.filter((item) => item.id !== section.id) })}>Remove section</button>
              </div>
            </details>)}
            <div className="flex flex-wrap gap-2">
              <label>Section type <select className={field} value={sectionType} onChange={(e) => setSectionType(e.target.value)}>
                {state.section_types.map((type) => <option key={type} value={type}>{type === "home" ? "Hero" : label(type)}</option>)}</select></label>
              <button type="button" className={field} disabled={page.sections.length >= 20}
                onClick={() => update({ sections: [...page.sections, { id: newId(), type: sectionType, visible: true }] })}>Add section</button>
            </div>
          </>}
        </fieldset>
        <Preview content={preview} mode="editable" selectedPath={previewPath} onPage={setPreviewPath} />
      </div>}
      {view === "navigation" && <fieldset disabled={!enabled} className="space-y-3">
        <legend className="font-semibold">Navigation editor</legend>
        <label>Menu <select className={field} value={menu} onChange={(e) => setMenu(e.target.value as typeof menu)}>
          <option value="header">Header</option><option value="footer">Footer</option></select></label>
        <MenuEditor items={state[menu]} change={(items) => setState({ ...state, [menu]: items })} pages={active} offers={state.offering_routes} />
      </fieldset>}
    </>}
  </Panel>;
}

function MenuEditor({ items, change, pages, offers, nested = false }: {
  items: MenuItem[]; change: (items: MenuItem[]) => void; pages: WebsitePage[];
  offers: Record<string, string>; nested?: boolean;
}) {
  const blank = { label: "New link", page_id: pages[0]?.id ?? null };
  return <div className="space-y-2">
    {items.map((item, index) => {
      function set(next: MenuItem) { change(items.map((entry, position) => position === index ? next : entry)); }
      const kind = item.children ? "dropdown" : item.url !== undefined ? "external" : item.offering_id !== undefined ? "offering" : "page";
      return <details key={index} className="space-y-2 rounded border p-2">
        <summary>{item.label}</summary>
        <Order index={index} total={items.length} onMove={(step) => change(move(items, index, step))} />
        <label className="grid gap-1">Menu label<input className={field} maxLength={80} value={item.label} onChange={(e) => set({ ...item, label: e.target.value })} /></label>
        <label className="grid gap-1">Link type<select className={field} value={kind} onChange={(e) => {
          const defaults = { label: item.label, visible: item.visible };
          switch (e.target.value) {
            case "external": set({ ...defaults, url: "" }); break;
            case "offering": set({ ...defaults, offering_id: Object.values(offers)[0] }); break;
            case "dropdown": set({ ...defaults, children: [blank] }); break;
            default: set({ ...defaults, page_id: pages[0]?.id });
          }
        }}><option value="page">Page</option><option value="offering" disabled={!Object.keys(offers).length}>Offering</option>
          <option value="external">External HTTPS link</option>{!nested && <option value="dropdown">Dropdown</option>}</select></label>
        {kind === "page" && <label className="grid gap-1">Target page<select className={field} value={item.page_id ?? ""}
          onChange={(e) => set({ ...item, page_id: e.target.value })}>{pages.map((page) => <option key={page.id} value={page.id}>{page.title}</option>)}</select></label>}
        {kind === "offering" && <label className="grid gap-1">Offering path<select className={field} value={item.offering_id ?? ""}
          onChange={(e) => set({ ...item, offering_id: e.target.value })}>{Object.entries(offers).map(([url, id]) => <option key={url} value={id}>{url}</option>)}</select></label>}
        {kind === "external" && <label className="grid gap-1">HTTPS address<input className={field} type="url" maxLength={512} value={item.url ?? ""}
          onChange={(e) => set({ ...item, url: e.target.value })} /></label>}
        {kind === "dropdown" && !nested && <MenuEditor items={item.children ?? []} change={(children) => set({ ...item, children })} pages={pages} offers={offers} nested />}
        <label><input type="checkbox" checked={item.visible !== false} onChange={(e) => set({ ...item, visible: e.target.checked })} /> Visible</label>
        <button type="button" className={field} onClick={() => change(items.filter((_, position) => index !== position))}>Remove link</button>
      </details>;
    })}
    <button type="button" className={field} disabled={items.length >= (nested ? 10 : 20)} onClick={() => change([...items, blank])}>Add menu link</button>
  </div>;
}
