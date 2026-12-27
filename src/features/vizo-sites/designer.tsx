"use client";

import { z } from "zod";
import { getMedia } from "@/services/media.service";
import { useCallback, useRef, useState } from "react";
import { errorMessage, siteApi } from "./api";
import { contrastWarnings, colorKeys, designSchema, label, type Design, type DesignerData, type DesignMutation } from "./design-contract";
import type { WebsiteContent } from "./content";
import { button, Feedback, field, Preview, useRequest } from "./ui";
import styles from "./designer.module.css";

type History = { past: Design[]; present: Design; future: Design[] };
const fresh = (present: Design): History => ({ past: [], present, future: [] });
type Option = keyof DesignerData["options"];
const groups = {
  Typography: ["typography", "heading_font", "body_font", "heading_weight", "body_size", "heading_scale", "line_height"],
  Header: ["header", "logo_size", "header_height", "navigation_alignment", "sticky"],
  Hero: ["hero", "alignment", "image_alignment", "hero_height", "hero_background", "overlay", "secondary_action"],
  Sections: ["section", "width", "spacing", "section_background", "section_heading", "columns"],
  "Buttons and cards": ["button", "button_size", "button_radius", "card", "card_radius", "card_border", "card_shadow", "card_padding", "card_alignment"],
  "Gallery and images": ["gallery", "fit", "ratio"],
  Footer: ["footer"],
} as const satisfies Record<string, readonly Option[]>;
const libraryImage = z.object({
  public_id: z.string().regex(/^MED-[A-Z0-9]{10}$/),
  name: z.string(), url: z.string().url(),
});


export function Designer({ id, content }: { id: string; content: WebsiteContent }) {
  const request = useCallback((signal: AbortSignal) => siteApi.design(id, signal), [id]);
  const state = useRequest(request);
  return state?.value?.can_edit ? <DesignerWorkspace id={id} content={content} initial={state.value} />
    : state?.error ? <Feedback error={state.error} /> : !state ? <p role="status">Loading design options…</p> : null;
}

function DesignerWorkspace({ id, content, initial }: { id: string; content: WebsiteContent; initial: DesignerData }) {
  const [server, setServer] = useState(initial);
  const [history, setHistory] = useState(() => fresh(initial.design ?? initial.defaults));
  const [presetId, setPresetId] = useState("");
  const [presetName, setPresetName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const saving = useRef(false);
  const [images, setImages] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [loadMedia, setLoadMedia] = useState(false);
  const mediaRequest = useCallback(async () => {
    if (!loadMedia) return null;
    const library = await getMedia(id, { page, type: "image", is_active: true, per_page: 24 });
    return { items: z.array(libraryImage).parse(library.items), last: library.pagination.last_page };
  }, [id, page, loadMedia]);
  const media = useRequest(mediaRequest);
  const design = history.present;
  const dirty = JSON.stringify(design) !== JSON.stringify(server.design ?? server.defaults);
  const activePreset = server.custom_presets[presetId];
  const previewPreset = activePreset?.design ?? server.builtin_presets[presetId];
  const valid = designSchema.safeParse(design);
  const warnings = valid.success ? contrastWarnings(valid.data) : [];

  function change(next: Design) {
    setHistory((state) => ({ past: [...state.past, state.present].slice(-30), present: next, future: [] }));
  }

  function undo() {
    setHistory((state) => state.past.length ? {
      past: state.past.slice(0, -1), present: state.past.at(-1)!, future: [state.present, ...state.future],
    } : state);
  }

  function redo() {
    setHistory((state) => state.future.length ? {
      past: [...state.past, state.present], present: state.future[0], future: state.future.slice(1),
    } : state);
  }

  async function mutate(mutation: DesignMutation) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await siteApi.updateDesign(id, server.revision, mutation);
      setServer(updated);
      if (["save", "reset", "apply-preset"].includes(mutation.action)) {
        setHistory(fresh(updated.design ?? updated.defaults));
        setPresetId("");
      }
      if (mutation.action === "delete-preset") setPresetId("");
      setNotice("Changes saved.");
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function option(key: Option) {
    if (["header", "hero", "footer", "button", "card", "section"].includes(key)) {
      return <fieldset key={key} className="min-w-0"><legend>{label(key)} layout</legend>
        <div className="grid grid-cols-2 gap-1">
          {server.options[key].map((value) => <button key={value} type="button" aria-pressed={design[key] === value}
            className="min-w-0 rounded border border-slate-300 p-1.5 text-left text-xs focus-visible:outline-indigo-700 aria-pressed:border-indigo-700 aria-pressed:ring-1 aria-pressed:ring-indigo-700"
            onClick={() => change({ ...design, [key]: value })}>
            <span className={styles.swatch} data-field={key} data-value={value} aria-hidden="true">
              <i />{key !== "button" && <><i /><i /></>}
            </span>
            <span className="mt-1 block">{label(value)}</span>
          </button>)}
        </div>
      </fieldset>;
    }
    return <label className="grid gap-1" key={key}>{label(key)}
      <select className={field} value={design[key]} onChange={(event) => change({ ...design, [key]: event.target.value })}>
        {server.options[key].map((value) => <option key={value} value={value}>{label(value)}</option>)}
      </select>
    </label>;
  }
  const saved = server.design ?? server.defaults;
  const showing = previewPreset ? {
    ...previewPreset, heading: saved.heading, description: saved.description, alt: saved.alt,
    secondary_alt: saved.secondary_alt, image_id: saved.image_id, secondary_image_id: saved.secondary_image_id,
  } : (valid.success ? valid.data : server.design ?? server.defaults);
  function mediaUrl(key: "primary" | "secondary", image: string | null) {
    if (!image) return null;
    const initialImage = key === "primary" ? content.design?.image_id : content.design?.secondary_image_id;
    return images[image] ?? (initialImage === image ? content.hero_media?.[key] ?? null : null);
  }
  const heroMedia = {
    primary: mediaUrl("primary", showing.image_id),
    secondary: mediaUrl("secondary", showing.secondary_image_id),
  };
  const assets = { ...content.media_assets };
  if (heroMedia.primary && showing.image_id) assets[heroMedia.primary] = showing.image_id;
  if (heroMedia.secondary && showing.secondary_image_id) assets[heroMedia.secondary] = showing.secondary_image_id;

  return <section aria-label="Website designer" data-unsaved={dirty || busy || undefined} className="min-w-0 space-y-4 rounded-lg border border-slate-200 bg-white p-3 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-semibold">Website designer</h2>
        <p role="status">{notice || (dirty ? "Unsaved design changes" : server.design ? "Design saved" : "Template defaults")}</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={field} disabled={busy || !history.past.length} onClick={undo}>Undo</button>
        <button type="button" className={field} disabled={busy || !history.future.length} onClick={redo}>Redo</button>
        <button type="button" className={field} disabled={busy} onClick={() => {
          if (window.confirm("Restore all template design defaults?")) void mutate({ action: "reset" });
        }}>Restore defaults</button>
        <button type="button" className={button} disabled={busy || !dirty || !valid.success || warnings.length > 0} onClick={() => void mutate({ action: "save", design })}>
          {busy ? "Saving…" : "Save design"}
        </button>
      </div>
    </div>
    <Feedback error={error || (!valid.success ? "Enter valid hex colors and plain text within the field limits." : "")} />
    {warnings.length > 0 && <ul aria-label="Color contrast warnings" className="list-disc space-y-1 rounded border border-amber-300 bg-amber-50 p-4 pl-8 text-sm">
      {warnings.map((warning) => <li key={warning}>{warning}</li>)}
    </ul>}
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(14rem,17rem)_minmax(0,1fr)]">
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <legend className="sr-only">Design controls</legend>
        <details open className="rounded border border-slate-200 p-3">
          <summary className="cursor-pointer font-semibold">Brand presets</summary>
          <div className="mt-3 grid gap-2">
            <label className="grid gap-1">Preview preset<select className={field} value={presetId} onChange={(event) => setPresetId(event.target.value)}>
              <option value="">Current design</option>
              {Object.keys(server.builtin_presets).map((key) => <option key={key} value={key}>{label(key)}</option>)}
              {Object.entries(server.custom_presets).map(([key, preset]) => <option key={key} value={key}>{preset.name}</option>)}
            </select></label>
            {previewPreset && <button className={button} type="button" onClick={() => {
              if (window.confirm("Apply this preset? Unsaved design changes will be discarded.")) void mutate({ action: "apply-preset", preset_id: presetId });
            }}>Apply preset</button>}
            <label className="grid gap-1">Preset name<input className={field} maxLength={60} value={presetName} onChange={(event) => setPresetName(event.target.value)} /></label>
            <button type="button" className={field} disabled={dirty || !presetName.trim()} onClick={() => void mutate({ action: "create-preset", name: presetName.trim() })}>Save current design as preset</button>
            {activePreset && <>
              <button type="button" className={field} disabled={!presetName.trim()} onClick={() => void mutate({ action: "rename-preset", preset_id: presetId, name: presetName.trim() })}>Rename preset</button>
              <button type="button" className={field} onClick={() => {
                if (window.confirm("Delete this saved preset?")) void mutate({ action: "delete-preset", preset_id: presetId });
              }}>Delete preset</button>
            </>}
          </div>
        </details>
        <details className="rounded border border-slate-200 p-3"><summary className="cursor-pointer font-semibold">Colors</summary>
          <div className="mt-3 grid gap-2">{colorKeys.map((key) => <div key={key} className="grid grid-cols-[auto_1fr] items-end gap-2">
            <input className="min-h-10" aria-label={`Pick ${label(key)}`} type="color" value={/^#[0-9a-f]{6}$/i.test(design.colors[key]) ? design.colors[key] : "#000000"}
              onChange={(event) => change({ ...design, colors: { ...design.colors, [key]: event.target.value } })} />
            <label className="grid min-w-0 gap-1">{label(key)}<input className={field} maxLength={7} value={design.colors[key]}
              onChange={(event) => change({ ...design, colors: { ...design.colors, [key]: event.target.value } })} /></label>
          </div>)}</div>
          <button type="button" className={field} onClick={() => {
            if (window.confirm("Reset colors to template defaults?")) change({ ...design, colors: server.defaults.colors });
          }}>Reset colors</button>
        </details>
        {Object.entries(groups).map(([group, fields]) => <details className="rounded border border-slate-200 p-3" key={group}>
          <summary className="cursor-pointer font-semibold">{group}</summary>
          <div className="mt-3 grid gap-2">{fields.map(option)}
            <button type="button" className={field} onClick={() => {
              if (window.confirm(`Reset ${group.toLowerCase()} to template defaults?`)) {
                change({ ...design, ...Object.fromEntries(fields.map((key) => [key, server.defaults[key]])) });
              }
            }}>Reset {group.toLowerCase()}</button>
          </div>
        </details>)}
        <details className="rounded border border-slate-200 p-3" onToggle={(event) => {
          if (event.currentTarget.open) setLoadMedia(true);
        }}><summary className="cursor-pointer font-semibold">Hero content and crop</summary>
          <div className="mt-3 grid gap-2">
            <Feedback error={media?.error ?? null} />
            {loadMedia && !media && <p role="status">Loading image library…</p>}
            {(["image_id", "secondary_image_id"] as const).map((key) => <label key={key} className="grid gap-1">
              {key === "image_id" ? "Hero image" : "Editorial secondary image"}
              <select className={field} value={design[key] ?? ""} onChange={(event) => {
                const selected = media?.value?.items.find((item) => item.public_id === event.target.value);
                if (selected) setImages((value) => ({ ...value, [selected.public_id]: selected.url }));
                change({ ...design, [key]: event.target.value || null });
              }}>
                <option value="">Use website default</option>
                {design[key] && !media?.value?.items.some((item) => item.public_id === design[key]) &&
                  <option value={design[key]}>Selected image</option>}
                {media?.value?.items.map((item) => <option key={item.public_id} value={item.public_id}>{item.name}</option>)}
              </select>
            </label>)}
            {media?.value && media.value.last > 1 && <div className="flex flex-wrap gap-2">
              <button type="button" className={field} onClick={() => setPage(page - 1)} disabled={page === 1}>Previous images</button>
              <button type="button" className={field} onClick={() => setPage(page + 1)} disabled={page >= media.value.last}>More images</button>
            </div>}
            {([["heading", 100], ["description", 280], ["alt", 160], ["secondary_alt", 160]] as const).map(([key, limit]) => <label key={key} className="grid gap-1">
              {key === "alt" ? "Image alternative text" : label(key)}
              <textarea className={field} maxLength={limit} value={design[key]} onChange={(event) => change({ ...design, [key]: event.target.value })} />
            </label>)}
            {(["focal_x", "focal_y"] as const).map((key) => <label key={key} className="grid gap-1">{label(key)} · {design[key]}%
              <input type="range" min={0} max={100} value={design[key]} onChange={(event) => change({ ...design, [key]: Number(event.target.value) })} />
            </label>)}
          </div>
        </details>
      </fieldset>
      <div className="min-w-0">
        {previewPreset && <p className="mb-2 text-sm" role="status">Previewing {activePreset?.name ?? label(presetId)}</p>}
        <Preview content={{ ...content, design: showing, hero_media: heroMedia, media_assets: assets }} mode="editable" />
      </div>
    </div>
  </section>;
}
