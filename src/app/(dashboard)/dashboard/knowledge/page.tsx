"use client";

import {
  Archive,
  BookOpenText,
  CheckCircle2,
  CircleHelp,
  FileCheck2,
  Lightbulb,
  LoaderCircle,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { KnowledgeFormModal } from "@/components/business-workspace/knowledge-form-modal";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  createKnowledgeEntry,
  deleteKnowledgeEntry,
  getKnowledgeEntries,
  getKnowledgeError,
  getKnowledgeFieldErrors,
  updateKnowledgeEntry,
  updateKnowledgeStatus,
} from "@/services/knowledge.service";
import type {
  KnowledgeEntry,
  KnowledgeForm,
  KnowledgeStatus,
  KnowledgeType,
} from "@/types/knowledge";

const typeLabels: Record<
  KnowledgeType,
  string
> = {
  faq: "FAQ",
  fact: "Fact",
  policy: "Policy",
  instruction: "Instruction",
  announcement: "Announcement",
};

function TypeIcon({
  type,
}: {
  type: KnowledgeType;
}) {
  if (type === "faq") {
    return <CircleHelp size={15} />;
  }

  if (type === "fact") {
    return <Lightbulb size={15} />;
  }

  if (type === "policy") {
    return <FileCheck2 size={15} />;
  }

  if (type === "announcement") {
    return <Megaphone size={15} />;
  }

  return <BookOpenText size={15} />;
}

function entryLabel(
  entry: KnowledgeEntry,
): string {
  return (
    (entry.type === "faq"
      ? entry.question
      : entry.title) ??
    "Untitled knowledge entry"
  );
}

export default function KnowledgePage() {
  const { selectedBusiness } =
    useBusinessWorkspace();

  const [entries, setEntries] =
    useState<KnowledgeEntry[]>([]);

  const [search, setSearch] =
    useState("");

  const [type, setType] = useState<
    "all" | KnowledgeType
  >("all");

  const [status, setStatus] =
    useState<
      "all" | KnowledgeStatus
    >("all");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [modalOpen, setModalOpen] =
    useState(false);

  const [editing, setEditing] =
    useState<KnowledgeEntry | null>(
      null,
    );

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [
    fieldErrors,
    setFieldErrors,
  ] = useState<
    Record<string, string>
  >({});

  const loadEntries =
    useCallback(async () => {
      if (!selectedBusiness) {
        setEntries([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result =
          await getKnowledgeEntries(
            selectedBusiness.public_id,
            {
              search,
              type,
              status,
            },
          );

        setEntries(result);
      } catch (requestError) {
        setError(
          getKnowledgeError(
            requestError,
            "Unable to load business knowledge.",
          ),
        );
      } finally {
        setLoading(false);
      }
    }, [
      selectedBusiness,
      search,
      type,
      status,
    ]);

  useEffect(() => {
    const timeout =
      window.setTimeout(() => {
        void loadEntries();
      }, 250);

    return () =>
      window.clearTimeout(timeout);
  }, [loadEntries]);

  const statistics = useMemo(
    () => ({
      total: entries.length,

      published: entries.filter(
        (entry) =>
          entry.status === "published",
      ).length,

      drafts: entries.filter(
        (entry) =>
          entry.status === "draft",
      ).length,

      featured: entries.filter(
        (entry) =>
          entry.is_featured,
      ).length,
    }),
    [entries],
  );

  function openCreate() {
    setEditing(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(
    entry: KnowledgeEntry,
  ) {
    setEditing(entry);
    setFieldErrors({});
    setModalOpen(true);
  }

  async function saveEntry(
    form: KnowledgeForm,
  ) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setFieldErrors({});

      const response = editing
        ? await updateKnowledgeEntry(
            selectedBusiness.public_id,
            editing.public_id,
            form,
          )
        : await createKnowledgeEntry(
            selectedBusiness.public_id,
            form,
          );

      setModalOpen(false);
      setEditing(null);

      await loadEntries();

      setMessage(
        response.message ??
          "Knowledge entry saved successfully.",
      );
    } catch (requestError) {
      setFieldErrors(
        getKnowledgeFieldErrors(
          requestError,
        ),
      );

      setError(
        getKnowledgeError(
          requestError,
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(
    entry: KnowledgeEntry,
    nextStatus: KnowledgeStatus,
  ) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setError("");

      const response =
        await updateKnowledgeStatus(
          selectedBusiness.public_id,
          entry.public_id,
          nextStatus,
        );

      await loadEntries();

      setMessage(
        response.message ??
          "Knowledge status updated successfully.",
      );
    } catch (requestError) {
      setError(
        getKnowledgeError(
          requestError,
        ),
      );
    }
  }

  async function removeEntry(
    entry: KnowledgeEntry,
  ) {
    const label =
      entryLabel(entry);

    if (
      !selectedBusiness ||
      !window.confirm(
        `Delete "${label}"?`,
      )
    ) {
      return;
    }

    try {
      setError("");

      const response =
        await deleteKnowledgeEntry(
          selectedBusiness.public_id,
          entry.public_id,
        );

      await loadEntries();

      setMessage(response.message);
    } catch (requestError) {
      setError(
        getKnowledgeError(
          requestError,
        ),
      );
    }
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center">
        <BookOpenText
          className="mx-auto text-indigo-500"
          size={28}
        />

        <h1 className="mt-3 text-[16px] font-semibold text-slate-900">
          Select a business
        </h1>

        <p className="mt-1 text-[12px] text-slate-500">
          Create or select a business
          before managing knowledge.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Business knowledge
          </p>

          <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-slate-900">
            {selectedBusiness.name} knowledge
          </h1>

          <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">
            Manage answers, policies,
            facts and instructions used
            by customers, search engines
            and AI systems.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
        >
          <Plus size={14} />
          Add knowledge
        </button>
      </div>

      {/* ERROR */}
      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
          {error}
        </div>
      ) : null}

      {/* SUMMARY */}
      <section className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          <div className="px-5 py-3.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
              Total entries
            </p>

            <p className="mt-1 text-[20px] font-semibold text-slate-900">
              {statistics.total}
            </p>
          </div>

          <div className="border-l border-[#edf0f5] px-5 py-3.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
              Published
            </p>

            <p className="mt-1 text-[20px] font-semibold text-emerald-600">
              {statistics.published}
            </p>
          </div>

          <div className="border-t border-[#edf0f5] px-5 py-3.5 lg:border-l lg:border-t-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
              Drafts
            </p>

            <p className="mt-1 text-[20px] font-semibold text-amber-500">
              {statistics.drafts}
            </p>
          </div>

          <div className="border-l border-t border-[#edf0f5] px-5 py-3.5 lg:border-t-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
              Featured
            </p>

            <p className="mt-1 text-[20px] font-semibold text-violet-500">
              {statistics.featured}
            </p>
          </div>
        </div>
      </section>

      {/* KNOWLEDGE WORKSPACE */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        {/* WORKSPACE TITLE */}
        <div className="flex flex-col gap-3 border-b border-[#edf0f5] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-800">
              Knowledge library
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-500">
              Review, publish and maintain
              your business information.
            </p>
          </div>

          <span className="text-[10px] text-slate-400">
            {entries.length}{" "}
            {entries.length === 1
              ? "entry"
              : "entries"}
          </span>
        </div>

        {/* FILTER BAR */}
        <div className="grid gap-2 border-b border-[#edf0f5] bg-slate-50/40 px-4 py-3 lg:grid-cols-[1fr_170px_160px]">
          <label className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={14}
            />

            <input
              value={search}
              placeholder="Search questions, policies and facts..."
              onChange={(event) =>
                setSearch(
                  event.target.value,
                )
              }
              className="h-10 w-full rounded-lg border border-[#dfe3ec] bg-white pl-9 pr-3 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </label>

          <select
            value={type}
            onChange={(event) =>
              setType(
                event.target.value as
                  | "all"
                  | KnowledgeType,
              )
            }
            className="h-10 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[12px] text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
          >
            <option value="all">
              All types
            </option>
            <option value="faq">
              FAQs
            </option>
            <option value="fact">
              Facts
            </option>
            <option value="policy">
              Policies
            </option>
            <option value="instruction">
              Instructions
            </option>
            <option value="announcement">
              Announcements
            </option>
          </select>

          <select
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value as
                  | "all"
                  | KnowledgeStatus,
              )
            }
            className="h-10 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[12px] text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
          >
            <option value="all">
              All statuses
            </option>
            <option value="draft">
              Draft
            </option>
            <option value="published">
              Published
            </option>
            <option value="archived">
              Archived
            </option>
          </select>
        </div>

        {loading ? (
          <div className="grid min-h-56 place-items-center">
            <div className="text-center">
              <LoaderCircle
                className="mx-auto animate-spin text-indigo-500"
                size={24}
              />

              <p className="mt-2 text-[11px] text-slate-400">
                Loading knowledge...
              </p>
            </div>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-12 text-center">
            <BookOpenText
              className="mx-auto text-slate-300"
              size={28}
            />

            <h3 className="mt-3 text-[14px] font-semibold text-slate-800">
              No knowledge entries found
            </h3>

            <p className="mt-1 text-[11px] text-slate-400">
              Add an FAQ, policy, fact
              or customer instruction.
            </p>
          </div>
        ) : (
          <>
            {/* DESKTOP HEADINGS */}
            <div className="hidden grid-cols-[minmax(320px,1.8fr)_120px_120px_170px_110px] border-b border-[#edf0f5] bg-slate-50/60 px-5 py-2.5 lg:grid">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Knowledge
              </span>

              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Type
              </span>

              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Status
              </span>

              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Details
              </span>

              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Actions
              </span>
            </div>

            {/* ENTRIES */}
            <div className="divide-y divide-[#edf0f5]">
              {entries.map((entry) => {
                const label =
                  entryLabel(entry);

                return (
                  <article
                    key={entry.public_id}
                    className="px-5 py-4 transition hover:bg-slate-50/60"
                  >
                    <div className="grid gap-3 lg:grid-cols-[minmax(320px,1.8fr)_120px_120px_170px_110px] lg:items-center">
                      {/* MAIN CONTENT */}
                      <div className="flex min-w-0 gap-3">
                        <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
                          <TypeIcon
                            type={entry.type}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3
                              title={label}
                              className="truncate text-[14px] font-semibold leading-5 text-slate-900"
                            >
                              {label}
                            </h3>

                            {entry.is_featured ? (
                              <Star
                                size={11}
                                className="shrink-0 fill-violet-100 text-violet-500"
                              />
                            ) : null}
                          </div>

                          <p className="mt-1.5 line-clamp-2 max-w-2xl whitespace-pre-line text-[12px] leading-[18px] text-slate-600">
                            {entry.content}
                          </p>
                        </div>
                      </div>

                      {/* TYPE */}
                      <div>
                        <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-600">
                          {
                            typeLabels[
                              entry.type
                            ]
                          }
                        </span>
                      </div>

                      {/* STATUS */}
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-semibold capitalize ${
                            entry.status ===
                            "published"
                              ? "bg-emerald-50 text-emerald-600"
                              : entry.status ===
                                  "archived"
                                ? "bg-slate-100 text-slate-500"
                                : "bg-amber-50 text-amber-600"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              entry.status ===
                              "published"
                                ? "bg-emerald-500"
                                : entry.status ===
                                    "archived"
                                  ? "bg-slate-400"
                                  : "bg-amber-400"
                            }`}
                          />

                          {entry.status}
                        </span>
                      </div>

                      {/* DETAILS */}
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">
                          {entry.category ||
                            "General"}
                        </span>

                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-medium uppercase text-slate-600">
                          {entry.language}
                        </span>
                      </div>

                      {/* ACTIONS */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Edit"
                          aria-label={`Edit ${label}`}
                          onClick={() =>
                            openEdit(entry)
                          }
                          className="grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil
                            size={13}
                          />
                        </button>

                        {entry.status !==
                        "published" ? (
                          <button
                            type="button"
                            title="Publish"
                            aria-label={`Publish ${label}`}
                            onClick={() =>
                              void changeStatus(
                                entry,
                                "published",
                              )
                            }
                            className="grid size-9 place-items-center rounded-lg text-emerald-600 transition hover:bg-emerald-50"
                          >
                            <Send
                              size={13}
                            />
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Unpublish"
                            aria-label={`Unpublish ${label}`}
                            onClick={() =>
                              void changeStatus(
                                entry,
                                "draft",
                              )
                            }
                            className="grid size-9 place-items-center rounded-lg text-amber-600 transition hover:bg-amber-50"
                          >
                            <Archive
                              size={13}
                            />
                          </button>
                        )}

                        <button
                          type="button"
                          title="Delete"
                          aria-label={`Delete ${label}`}
                          onClick={() =>
                            void removeEntry(
                              entry,
                            )
                          }
                          className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2
                            size={13}
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* EDIT / CREATE MODAL */}
      {modalOpen ? (
        <KnowledgeFormModal
          key={selectedBusiness.public_id}
          businessId={selectedBusiness.public_id}
          entry={editing}
          saving={saving}
          errors={fieldErrors}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSave={saveEntry}
        />
      ) : null}

      {/* SUCCESS MODAL */}
      {message ? (
        <div
          className="fixed inset-0 z-[130] grid place-items-center bg-slate-950/30 px-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Close confirmation"
            onClick={() =>
              setMessage("")
            }
            className="absolute inset-0 cursor-default"
          />

          <div className="relative z-10 w-full max-w-[390px] rounded-xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/10">
            <button
              type="button"
              aria-label="Close"
              onClick={() =>
                setMessage("")
              }
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100"
            >
              <X size={16} />
            </button>

            <div className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2
                size={22}
              />
            </div>

            <h2 className="mt-4 text-[18px] font-semibold text-slate-900">
              Knowledge updated
            </h2>

            <p className="mt-2 text-[13px] leading-5 text-slate-500">
              {message}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setMessage("")
                }
                className="h-9 rounded-lg bg-indigo-500 px-5 text-[12px] font-semibold text-white hover:bg-indigo-600"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
