"use client";

import { useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api";

interface Props {
  name: string;
  endpoint: string;
  select: (file: File) => void;
  busy: boolean;
  onBusy: (busy: boolean) => void;
}

export function ServiceImageSearch({ name, endpoint, select, busy, onBusy }: Props) {
  const [images, setImages] = useState<string[]>([]);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);

  async function search() {
    setOpen(true);
    setImages([]);
    setMessage("");
    onBusy(true);
    try {
      const result = await api.post<{ images: string[] }>(endpoint + "/images", { name });
      setImages(result.data.images);
      if (!result.data.images.length) setMessage("No photos found. Try Google Images.");
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Try Google Images or upload a file."));
    } finally {
      onBusy(false);
    }
  }

  async function download(source: string) {
    onBusy(true);
    setMessage("");
    try {
      const result = await api.post<Blob>(endpoint + "/download", { url: source }, { responseType: "blob" });
      select(new File([result.data], "service.webp", { type: result.data.type }));
      setOpen(false);
      setUrl("");
    } catch {
      setMessage("Could not import that image. Try another photo or paste the image itself.");
    } finally {
      onBusy(false);
    }
  }

  return (
    <div className="mt-4 border-t border-slate-100 pt-3 text-xs">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || name.length < 2} onClick={search}
          className="min-h-10 rounded-lg bg-indigo-50 px-3 font-semibold text-indigo-700 disabled:opacity-50">
          {busy ? "Working…" : "Find photos"}
        </button>
        <a target="_blank" rel="noopener noreferrer" onClick={() => setOpen(true)}
          href={"https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(name)}
          className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 px-3 font-semibold text-slate-700">
          Google Images ↗
        </a>
      </div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="py-2 font-medium text-indigo-700">{open ? "Hide image tools" : "Paste image or link"}</button>
      {open && (
        <div className="space-y-2">
          <p className="text-slate-500">Choose a photo you have permission to use. Save the service to keep it.</p>
          <div className="grid grid-cols-3 gap-2">
            {images.map((src, index) => (
              <div key={src} className="min-w-0">
                <button type="button" disabled={busy} onClick={() => download(src)}
                  className="block w-full overflow-hidden rounded-lg bg-slate-100 hover:ring-2 hover:ring-indigo-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} referrerPolicy="no-referrer" loading="lazy"
                    alt={`Use photo ${index + 1}`} className="aspect-square w-full object-cover" />
                </button>
                <a className="block truncate py-1 text-[10px] text-slate-500 underline" href={src}
                  target="_blank" rel="noopener noreferrer">{new URL(src).hostname}</a>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input aria-label="Paste image or image address" placeholder="Paste image or HTTPS link"
              className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-2 text-base sm:text-xs"
              value={url} disabled={busy} onChange={event => setUrl(event.target.value)}
              onPaste={event => {
                const file = event.clipboardData.files[0];
                if (file) {
                  event.preventDefault();
                  select(file);
                  setMessage("");
                  setOpen(false);
                }
              }}
              onKeyDown={event => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (url.trim()) void download(url.trim());
                }
              }} />
            <button type="button" disabled={busy || !url.trim()} onClick={() => download(url.trim())}
              className="rounded-lg bg-indigo-600 px-3 font-semibold text-white disabled:opacity-50">Import</button>
          </div>
          {message && <p role="status" className="text-amber-800">{message}</p>}
        </div>
      )}
    </div>
  );
}
