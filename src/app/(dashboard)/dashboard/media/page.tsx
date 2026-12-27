"use client";

import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FileVideo,
  Image as ImageIcon,
  LoaderCircle,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  deleteMedia,
  getMedia,
  getMediaError,
  updateMedia,
  uploadMedia,
} from "@/services/media.service";
import type {
  MediaAsset,
  MediaFilterType,
  MediaUpdateForm,
} from "@/types/media";

const acceptedFiles =
  "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,application/pdf";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;

  const kilobytes = bytes / 1024;

  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }

  return `${(kilobytes / 1024).toFixed(1)} MB`;
}

function formatDate(value?: string | null): string {
  if (!value) return "Unknown date";

  return new Intl.DateTimeFormat("en-RW", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function FilePreview({ media }: { media: MediaAsset }) {
  if (media.type === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={media.url}
        alt={media.alt_text || media.name}
        className="size-full object-cover transition duration-500 group-hover:scale-105"
      />
    );
  }

  if (media.type === "video") {
    return (
      <video
        src={media.url}
        controls
        preload="metadata"
        className="size-full bg-slate-950 object-contain"
      />
    );
  }

  return (
    <div className="grid size-full place-items-center bg-red-50 text-red-600">
      <div className="text-center">
        <FileText className="mx-auto" size={46} />
        <p className="mt-2 text-sm font-black uppercase">
          {media.extension || "Document"}
        </p>
      </div>
    </div>
  );
}

function EditMediaModal({
  media,
  saving,
  onClose,
  onSave,
}: {
  media: MediaAsset;
  saving: boolean;
  onClose: () => void;
  onSave: (form: MediaUpdateForm) => Promise<void>;
}) {
  const [form, setForm] = useState<MediaUpdateForm>({
    name: media.name,
    alt_text: media.alt_text ?? "",
    caption: media.caption ?? "",
    is_active: media.is_active,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave(form);
  }

  return (
    <div className="fixed inset-0 z-[120] overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[2px]">
      <div className="flex min-h-full items-center justify-center">
        <form
          onSubmit={submit}
          className="w-full max-w-[760px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15"
        >
          <header className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
                Media information
              </p>
              <h2 className="mt-1 text-[18px] font-semibold text-slate-900">
                Edit {media.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100"
            >
              <X size={14} />
            </button>
          </header>

          <div className="grid gap-4 p-4 sm:grid-cols-[250px_1fr]">
            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 sm:row-span-4">
              <FilePreview media={media} />
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Media name</span>
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                className="mt-1.5 h-9 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
              />
            </label>

            {media.type === "image" ? (
              <label className="block">
                <span className="text-sm font-bold">Alternative text</span>
                <input
                  maxLength={500}
                  value={form.alt_text}
                  placeholder="Describe the image for search engines and accessibility."
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      alt_text: event.target.value,
                    }))
                  }
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                />
              </label>
            ) : null}

            <label className="block">
              <span className="text-sm font-bold">Caption</span>
              <textarea
                rows={4}
                maxLength={5000}
                value={form.caption}
                placeholder="Optional information about this media."
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    caption: event.target.value,
                  }))
                }
                className="mt-1.5 min-h-[82px] w-full resize-none rounded-lg border border-[#dfe3ec] px-3 py-2 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e5e8ef] px-3 py-2.5 sm:col-start-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    is_active: event.target.checked,
                  }))
                }
                className="size-4 accent-blue-600"
              />
              <span>
                <span className="block text-[11px] font-semibold text-slate-700">Active media</span>
                <span className="text-[9px] text-slate-400">
                  Allow this file to be used in published business content.
                </span>
              </span>
            </label>
          </div>

          <footer className="flex justify-end gap-2 border-t border-[#edf0f5] bg-slate-50/60 px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[11px] font-semibold text-slate-600"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[11px] font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              Save changes
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

export default function MediaPage() {
  const { selectedBusiness } = useBusinessWorkspace();

  const [items, setItems] = useState<MediaAsset[]>([]);
  const [type, setType] = useState<MediaFilterType>("all");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadMedia = useCallback(async () => {
    if (!selectedBusiness) {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await getMedia(selectedBusiness.public_id, {
        search,
        type,
        is_active: activeFilter === "all" ? null : activeFilter === "active",
        per_page: 50,
      });

      setItems(result.items);
    } catch (requestError) {
      setError(
        getMediaError(requestError, "Unable to load the media library."),
      );
    } finally {
      setLoading(false);
    }
  }, [selectedBusiness, search, type, activeFilter]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadMedia();
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [loadMedia]);

  async function uploadFiles(files: File[]) {
    if (!selectedBusiness || files.length === 0) return;

    const allowedExtensions = [
      "jpg",
      "jpeg",
      "png",
      "webp",
      "gif",
      "pdf",
      "mp4",
      "mov",
      "webm",
    ];

    const invalid = files.find((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

      return !allowedExtensions.includes(extension);
    });

    if (invalid) {
      setError(
        `"${invalid.name}" is not supported. Use images, PDF, MP4, MOV or WebM.`,
      );
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      for (const file of files) {
        await uploadMedia(selectedBusiness.public_id, file);
      }

      setMessage(
        files.length === 1
          ? "Media uploaded successfully."
          : `${files.length} files uploaded successfully.`,
      );

      await loadMedia();
    } catch (requestError) {
      setError(getMediaError(requestError, "Unable to upload media."));
    } finally {
      setUploading(false);
    }
  }

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    void uploadFiles(files);
    event.target.value = "";
  }

  function dropFiles(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);

    void uploadFiles(Array.from(event.dataTransfer.files));
  }

  async function saveMedia(form: MediaUpdateForm) {
    if (!selectedBusiness || !editing) return;

    try {
      setSaving(true);
      setError("");

      const response = await updateMedia(
        selectedBusiness.public_id,
        editing.public_id,
        form,
      );

      setMessage(response.message ?? "Media updated successfully.");
      setEditing(null);
      await loadMedia();
    } catch (requestError) {
      setError(getMediaError(requestError, "Unable to update media."));
    } finally {
      setSaving(false);
    }
  }

  async function removeMedia(media: MediaAsset) {
    if (
      !selectedBusiness ||
      !window.confirm(`Permanently delete "${media.name}" and its stored file?`)
    ) {
      return;
    }

    try {
      setError("");

      const response = await deleteMedia(
        selectedBusiness.public_id,
        media.public_id,
      );

      setMessage(response.message);
      await loadMedia();
    } catch (requestError) {
      setError(getMediaError(requestError, "Unable to delete media."));
    }
  }

  if (!selectedBusiness) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-600">
        Create or select a business before managing media.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
          Media management
        </p>
        <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-slate-900">
          {selectedBusiness.name} media library
        </h1>
        <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">
          Upload business images, videos, menus and documents for your profile,
          website and visibility content.
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[12px] font-medium text-emerald-700">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
          {error}
        </div>
      ) : null}

      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={dropFiles}
        className={`rounded-xl border border-dashed px-4 py-3.5 text-center transition ${
          dragging ? "border-indigo-400 bg-indigo-50" : "border-slate-300 bg-white"
        }`}
      >
        {uploading ? (
          <LoaderCircle
            className="mx-auto animate-spin text-indigo-500"
            size={20}
          />
        ) : (
          <Upload className="mx-auto text-indigo-500" size={20} />
        )}

        <h2 className="mt-2 text-[13px] font-semibold text-slate-800">
          {uploading ? "Uploading your files..." : "Upload business media"}
        </h2>

        <p className="mx-auto mt-1 max-w-xl text-[10px] leading-4 text-slate-400">
          Drag files here or choose them from your device. Images, videos and
          PDF documents are supported.
        </p>

        <label
          className={`mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 text-[10px] font-semibold text-white transition hover:bg-indigo-600 ${
            uploading ? "pointer-events-none opacity-60" : "cursor-pointer"
          }`}
        >
          <Upload size={17} />
          Choose files
          <input
            type="file"
            multiple
            accept={acceptedFiles}
            disabled={uploading}
            onChange={chooseFiles}
            className="sr-only"
          />
        </label>
      </div>

      <section className="rounded-xl border border-[#e2e5ed] bg-white p-3">
        <div className="grid gap-2 lg:grid-cols-[1fr_170px_160px]">
          <label className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
            <input
              value={search}
              placeholder="Search media..."
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 w-full rounded-lg border border-[#dfe3ec] bg-white pl-9 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </label>

          <select
            value={type}
            onChange={(event) => setType(event.target.value as MediaFilterType)}
            className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] text-slate-600 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
          >
            <option value="all">All file types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="document">Documents</option>
          </select>

          <select
            value={activeFilter}
            onChange={(event) =>
              setActiveFilter(
                event.target.value as "all" | "active" | "inactive",
              )
            }
            className="h-11 rounded-xl border border-slate-200 px-4"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="grid min-h-44 place-items-center rounded-xl border border-[#e2e5ed] bg-white">
          <LoaderCircle className="animate-spin text-blue-600" size={34} />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-[#e2e5ed] bg-white py-10 text-center">
          <ImageIcon className="mx-auto text-slate-300" size={28} />
          <h2 className="mt-3 text-[14px] font-semibold text-slate-800">
            No media found
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Upload your first business image, video or document.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((media) => (
            <article
              key={media.public_id}
              className="group relative aspect-[16/9] min-w-0 overflow-hidden rounded-xl border border-[#e2e5ed] bg-slate-900"
            >
              {/* MEDIA */}
              {media.type === "image" ? (
                <>
                  {/* background fill */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={media.url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 size-full scale-110 object-cover opacity-65 blur-lg"
                  />

                  {/* full original image */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={media.url}
                    alt={media.alt_text || media.name}
                    className="absolute inset-0 size-full object-contain"
                  />
                </>
              ) : media.type === "video" ? (
                <video
                  src={media.url}
                  preload="metadata"
                  muted
                  className="absolute inset-0 size-full bg-slate-950 object-cover"
                />
              ) : (
                <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-red-50 to-slate-200 text-red-500">
                  <div className="text-center">
                    <FileText
                      className="mx-auto"
                      size={30}
                    />

                    <p className="mt-2 text-[10px] font-semibold uppercase">
                      {media.extension || "Document"}
                    </p>
                  </div>
                </div>
              )}

              {/* GRADIENT FOR TEXT */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/20 to-transparent" />

              {/* STATUS */}
              <span
                className={`absolute left-2 top-2 rounded-md px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.05em] shadow-sm backdrop-blur ${
                  media.is_active
                    ? "bg-emerald-50/95 text-emerald-600"
                    : "bg-slate-100/95 text-slate-600"
                }`}
              >
                {media.is_active
                  ? "Active"
                  : "Inactive"}
              </span>

              {/* ACTIONS */}
              <div className="absolute right-2 top-2 flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                <a
                  href={media.url}
                  target="_blank"
                  rel="noreferrer"
                  title="Open file"
                  aria-label={`Open ${media.name}`}
                  className="grid size-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-indigo-600"
                >
                  <ExternalLink size={13} />
                </a>

                <button
                  type="button"
                  title="Edit media"
                  aria-label={`Edit ${media.name}`}
                  onClick={() =>
                    setEditing(media)
                  }
                  className="grid size-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-indigo-600"
                >
                  <Pencil size={13} />
                </button>

                <button
                  type="button"
                  title="Delete media"
                  aria-label={`Delete ${media.name}`}
                  onClick={() =>
                    void removeMedia(media)
                  }
                  className="grid size-8 place-items-center rounded-lg bg-white/90 text-red-500 shadow-sm backdrop-blur transition hover:bg-red-50"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {/* INFORMATION OVER IMAGE */}
              <div className="absolute inset-x-0 bottom-0 p-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 text-white/75">
                    {media.type === "image" ? (
                      <ImageIcon size={12} />
                    ) : media.type === "video" ? (
                      <FileVideo size={12} />
                    ) : (
                      <FileText size={12} />
                    )}
                  </span>

                  <h2
                    title={media.name}
                    className="min-w-0 flex-1 truncate text-[12px] font-semibold text-white"
                  >
                    {media.name}
                  </h2>
                </div>

                <p
                  title={media.original_name}
                  className="mt-0.5 truncate text-[8px] text-white/55"
                >
                  {media.original_name}
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[8px] font-medium text-white/80 backdrop-blur">
                    {formatBytes(media.size)}
                  </span>

                  {media.width &&
                  media.height ? (
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[8px] font-medium text-white/80 backdrop-blur">
                      {media.width} × {media.height}
                    </span>
                  ) : null}

                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[8px] font-medium text-white/80 backdrop-blur">
                    {formatDate(media.created_at)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing ? (
        <EditMediaModal
          media={editing}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={saveMedia}
        />
      ) : null}
    </div>
  );
}
