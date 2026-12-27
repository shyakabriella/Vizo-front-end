"use client";

import {
  BookOpenText,
  CalendarDays,
  Link2,
  LoaderCircle,
  Save,
  Sparkles,
  Settings2,
  Star,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useState,
  useLayoutEffect,
  useRef,
} from "react";

import { KnowledgeFieldAI } from "./knowledge-field-ai";
import { generateKnowledgeDraft } from "@/services/knowledge.service";
import { ResearchSources, useKnowledgeError } from "./knowledge-research";
import type {
  KnowledgeEntry,
  KnowledgeForm,
  KnowledgeField,
  KnowledgeResearch,
  KnowledgeType,
} from "@/types/knowledge";

interface Props {
  businessId: string;
  entry: KnowledgeEntry | null;
  saving: boolean;
  errors: Record<string, string>;
  onClose: () => void;
  onSave: (
    form: KnowledgeForm,
  ) => Promise<void>;
}

const categorySuggestions = [
  "booking",
  "payment",
  "pricing",
  "services",
  "accessibility",
  "parking",
  "delivery",
  "location",
  "opening-hours",
  "appointments",
  "cancellation",
  "general",
];

const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] " +
  "bg-white px-3 text-[12px] text-slate-700 outline-none transition " +
  "placeholder:text-slate-400 focus:border-indigo-300 " +
  "focus:ring-2 focus:ring-indigo-50";

const labelClass =
  "text-[12px] font-semibold text-slate-700";

function makeForm(
  entry: KnowledgeEntry | null,
): KnowledgeForm {
  return {
    type:
      entry?.type ?? "faq",

    category:
      entry?.category ?? "",

    title:
      entry?.title ?? "",

    question:
      entry?.question ?? "",

    content:
      entry?.content ?? "",

    language:
      entry?.language ?? "en",

    source_url:
      entry?.source_url ?? "",

    is_featured:
      entry?.is_featured ?? false,

    sort_order:
      String(entry?.sort_order ?? 0),

    valid_from:
      entry?.valid_from ?? "",

    valid_until:
      entry?.valid_until ?? "",
  };
}

export function KnowledgeFormModal({
  businessId,
  entry,
  saving,
  errors,
  onClose,
  onSave,
}: Props) {
  const [form, setForm] =
    useState<KnowledgeForm>(() =>
      makeForm(entry),
    );

  const [topic, setTopic] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [classified, setClassified] = useState(false);
  const [generated, setGenerated] = useState(false);
  const {error: aiError, waiting, clear, report} = useKnowledgeError();
  const [web, setWeb] = useState(false);
  const [guidance, setGuidance] = useState("");
  const [research, setResearch] = useState<KnowledgeResearch>();
  const pending = useRef<AbortController | null>(null);

  useLayoutEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
  }, [businessId]);

  async function generate() {
    if (pending.current || saving || entry || waiting) return;
    if ([form.content, form.title, form.question, form.category].some(Boolean)
      && !window.confirm("Replace the current category, title, question and content with an AI draft?")) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    clear();
    try {
      const draft = await generateKnowledgeDraft(businessId, {
        type: form.type, language: form.language,
        topic: topic.trim(), details: details.trim(),
      }, controller.signal);
      if (controller.signal.aborted) return;
      setForm(current => ({
        ...current, research_urls: undefined,
        source_url: current.source_url === research?.primary_url ? "" : current.source_url, type: draft.type, language: draft.language,
        category: draft.category, title: draft.title,
        question: draft.question || "", content: draft.content,
      }));
      setClassified(false);
      setResearch(undefined);
      setGenerated(true);
    } catch (error) {
      if (!controller.signal.aborted) {
        report(error);
      }
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  function update<
    K extends keyof KnowledgeForm,
  >(
    field: K,
    value: KnowledgeForm[K],
  ) {
    const reset = ["type", "question", "language"].includes(field);
    if (reset) setResearch(undefined);
    setClassified(false);
    setForm((current) => ({
      ...current,
      ...(reset ? { research_urls: undefined, source_url: current.source_url === research?.primary_url ? "" : current.source_url } : {}),
      [field]: value,
    }));
  }

  function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (!pending.current && !saving) void onSave(form);
  }

  const isFaq =
    form.type === "faq";

  function fieldControl(mode: KnowledgeField) {
    const field = mode === "answer" ? "content" : mode;
    const input = {
      mode, type: form.type, language: form.language,
      current: form[field], topic, details, category: form.category,
      context: mode === "answer" ? form.question :
        mode === "content" ? form.title : form.content,
    };
    // Remount on context changes to abort requests and discard obsolete previews.
    return <KnowledgeFieldAI
      key={JSON.stringify([businessId, entry?.public_id, input, busy, saving])}
      web={web} setWeb={setWeb} guidance={guidance} setGuidance={setGuidance}
      businessId={businessId} entryId={entry?.public_id} input={input}
      onAccept={(value, classification) => {
        if (!classification) return update(field, value);
        const result = classification.research;
        const urls = Array.from(new Set(result?.sources.flatMap(source =>
          source.identity === "matched" && source.url?.startsWith("https://") ? [source.url] : []) ?? []));
        setResearch(result);
        setForm(current => ({
          ...current, source_url: (current.source_url === research?.primary_url ? "" : current.source_url) || result?.primary_url || "",
          research_urls: urls.length > 1 ? urls : undefined, content: value, type: classification.type, category: classification.category,
        }));
        setClassified(true);
      }}
    />;
  }

  const classification = (
    <>
                  <label>
                    <span className={labelClass}>
                      Knowledge type
                    </span>

                    <select
                      value={form.type}
                      onChange={(event) =>
                        update(
                          "type",
                          event.target
                            .value as KnowledgeType,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="faq">
                        Frequently asked question
                      </option>

                      <option value="fact">
                        Business fact
                      </option>

                      <option value="policy">
                        Policy
                      </option>

                      <option value="instruction">
                        Instruction
                      </option>

                      <option value="announcement">
                        Announcement
                      </option>
                    </select>
                  </label>

                  <label>
                    <span className={labelClass}>
                      Language
                    </span>

                    <select
                      value={form.language}
                      onChange={(event) =>
                        update(
                          "language",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="en">
                        English
                      </option>
                      <option value="rw">
                        Kinyarwanda
                      </option>
                      <option value="fr">
                        French
                      </option>
                      <option value="sw">
                        Swahili
                      </option>
                    </select>
                  </label>

    </>
  );

  return (
    <div className="fixed inset-0 z-[120] overflow-y-auto bg-slate-950/45 px-4 py-5 backdrop-blur-[2px]">
      <div className="flex min-h-full items-center justify-center">
        <form
          onSubmit={submit}
          className="w-full max-w-[1120px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15"
        >
          {/* HEADER */}
          <header className="flex items-center justify-between border-b border-[#edf0f5] px-6 py-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
                Business knowledge
              </p>

              <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-slate-900">
                {entry
                  ? "Edit knowledge entry"
                  : "Add knowledge entry"}
              </h2>

              <p className="mt-1 text-[11px] text-slate-500">
                Add reliable information customers,
                search engines and AI systems can understand.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={17} />
            </button>
          </header>

          <fieldset disabled={busy || saving} className="min-w-0">
          {!entry && (
            <details className="mx-5 mt-5 rounded-xl border border-indigo-100 bg-indigo-50/30 p-4">
              <summary className="cursor-pointer text-[13px] font-semibold text-indigo-700">
                <Sparkles size={16} className="mr-2 inline" />
                Generate with AI
              </summary>
              <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
                {classification}
                <label className={labelClass}>
                  Topic or customer question
                  <input value={topic} maxLength={300} className={inputClass}
                    placeholder="Do you deliver in Kigali?"
                    onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }}
                    onChange={e => setTopic(e.target.value)} />
                </label>
                <label className={labelClass}>
                  Business information
                  <textarea rows={3} maxLength={2000}
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white p-3 font-normal"
                    placeholder="We deliver within Kigali. Order through our website."
                    value={details} onChange={e => setDetails(e.target.value)} />
                </label>
              </div>
              <p className="my-3 text-xs text-slate-600">
                Share only confirmed public facts. Gemini receives these details and relevant public business information.
              </p>
              <button type="button" onClick={generate}
                disabled={waiting || busy || saving || topic.trim().length < 2 || details.trim().length < 5}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
                {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {busy ? "Generating…" : generated ? "Regenerate" : "Generate with AI"}
              </button>
              {aiError && <p role="alert" className="mt-2 text-xs text-red-600">{aiError}</p>}
            </details>
          )}
          {generated && <p role="status" className="mx-5 mt-3 text-xs font-medium text-indigo-700">
            Review and edit every detail before saving. This AI draft has not been saved.
          </p>}
          {/* CONTENT */}
          <div className="grid gap-5 p-5 lg:grid-cols-[1.45fr_0.85fr]">
            {/* LEFT - KNOWLEDGE CONTENT */}
            <section className="overflow-hidden rounded-xl border border-[#e3e7ee]">
              <div className="flex items-center gap-3 border-b border-[#edf0f5] px-4 py-3">
                <div className="grid size-9 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
                  <BookOpenText size={16} />
                </div>

                <div>
                  <h3 className="text-[14px] font-semibold text-slate-800">
                    Knowledge content
                  </h3>

                  <p className="text-[11px] text-slate-500">
                    Use only public facts with Gemini. Review suggestions before accepting.
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-4">
                {isFaq ? (
                  <div>
                    {fieldControl("question")}
                    <textarea id="knowledge-question"
                      required
                      rows={2}
                      maxLength={2000}
                      value={form.question}
                      placeholder="Example: Do you accept mobile money?"
                      onChange={(event) =>
                        update(
                          "question",
                          event.target.value,
                        )
                      }
                      className="mt-1.5 min-h-[76px] w-full resize-none rounded-lg border border-[#dfe3ec] bg-white px-3 py-2.5 text-[13px] leading-5 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                    />

                    {errors.question ? (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.question}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {(!isFaq || generated || form.title) && (
                <div>
                    {isFaq ? <label className={labelClass} htmlFor="knowledge-title">Title (optional)</label> : fieldControl("title")}
                    <input id="knowledge-title"
                      required={!isFaq}
                      maxLength={255}
                      value={form.title}
                      placeholder="Enter a clear title"
                      onChange={(event) =>
                        update(
                          "title",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />

                    {errors.title ? (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.title}
                      </p>
                    ) : null}
                  </div>
                )}

                <div>
                    {fieldControl(isFaq ? "answer" : "content")}
                    <textarea id={isFaq ? "knowledge-answer" : "knowledge-content"}
                    required
                    rows={7}
                    maxLength={50000}
                    value={form.content}
                    placeholder={
                      isFaq
                        ? "Provide a clear and accurate answer."
                        : "Write the business information clearly and accurately."
                    }
                    onChange={(event) =>
                      update(
                        "content",
                        event.target.value,
                      )
                    }
                    className="mt-1.5 min-h-[190px] w-full resize-none rounded-lg border border-[#dfe3ec] bg-white px-3 py-3 text-[13px] leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                  />

                  {isFaq && <ResearchSources research={research} />}
                  {classified && (
                    <p role="status" className="mt-1 text-xs text-indigo-700">
                      Answer and classification generated successfully. Please review before saving.
                    </p>
                  )}
                  {errors.content ? (
                    <p className="mt-1 text-[11px] font-medium text-red-500">
                      {errors.content}
                    </p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* RIGHT */}
            <div className="space-y-4">
              {/* CLASSIFICATION */}
              <section className="overflow-hidden rounded-xl border border-[#e3e7ee]">
                <div className="flex items-center gap-3 border-b border-[#edf0f5] px-4 py-3">
                  <div className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-500">
                    <Settings2 size={16} />
                  </div>

                  <div>
                    <h3 className="text-[14px] font-semibold text-slate-800">
                      Classification
                    </h3>

                    <p className="text-[11px] text-slate-500">
                      Organize how this entry is used.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {classification}
                  <label className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
                    <span className={labelClass}>
                      Category
                    </span>

                    <input
                      list="knowledge-categories"
                      value={form.category}
                      placeholder="Example: booking, payment, accessibility"
                      onChange={(event) =>
                        update(
                          "category",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />

                    <datalist id="knowledge-categories">
                      {categorySuggestions.map(
                        (category) => (
                          <option
                            key={category}
                            value={category}
                          />
                        ),
                      )}
                    </datalist>

                    {errors.category ? (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.category}
                      </p>
                    ) : null}
                  </label>
                </div>
              </section>

              {/* SOURCE & VALIDITY */}
              <section className="overflow-hidden rounded-xl border border-[#e3e7ee]">
                <div className="flex items-center gap-3 border-b border-[#edf0f5] px-4 py-3">
                  <div className="grid size-9 place-items-center rounded-lg bg-cyan-50 text-cyan-500">
                    <Link2 size={16} />
                  </div>

                  <div>
                    <h3 className="text-[14px] font-semibold text-slate-800">
                      Source & validity
                    </h3>

                    <p className="text-[11px] text-slate-500">
                      Optional source and active date range.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <label className="block">
                    <span className={labelClass}>
                      Source URL
                    </span>

                    <input
                      type="url"
                      value={form.source_url}
                      placeholder="https://..."
                      onChange={(event) =>
                        update(
                          "source_url",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />

                    {errors.source_url ? (
                      <p className="mt-1 text-[11px] font-medium text-red-500">
                        {errors.source_url}
                      </p>
                    ) : null}
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    <label>
                      <span className={labelClass}>
                        Valid from
                      </span>

                      <div className="relative">
                        <CalendarDays
                          size={13}
                          className="pointer-events-none absolute left-3 top-[15px] text-slate-400"
                        />

                        <input
                          type="date"
                          value={form.valid_from}
                          onChange={(event) =>
                            update(
                              "valid_from",
                              event.target.value,
                            )
                          }
                          className={`${inputClass} pl-9`}
                        />
                      </div>
                    </label>

                    <label>
                      <span className={labelClass}>
                        Valid until
                      </span>

                      <div className="relative">
                        <CalendarDays
                          size={13}
                          className="pointer-events-none absolute left-3 top-[15px] text-slate-400"
                        />

                        <input
                          type="date"
                          value={form.valid_until}
                          onChange={(event) =>
                            update(
                              "valid_until",
                              event.target.value,
                            )
                          }
                          className={`${inputClass} pl-9`}
                        />
                      </div>
                    </label>
                  </div>

                  {errors.valid_from ? (
                    <p className="text-[11px] font-medium text-red-500">
                      {errors.valid_from}
                    </p>
                  ) : null}

                  {errors.valid_until ? (
                    <p className="text-[11px] font-medium text-red-500">
                      {errors.valid_until}
                    </p>
                  ) : null}
                </div>
              </section>

              {/* DISPLAY OPTIONS */}
              <section className="overflow-hidden rounded-xl border border-[#e3e7ee]">
                <div className="flex items-center gap-3 border-b border-[#edf0f5] px-4 py-3">
                  <div className="grid size-9 place-items-center rounded-lg bg-amber-50 text-amber-500">
                    <Star size={16} />
                  </div>

                  <div>
                    <h3 className="text-[14px] font-semibold text-slate-800">
                      Display options
                    </h3>
                  </div>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-[1fr_130px] lg:grid-cols-1 xl:grid-cols-[1fr_130px]">
                  <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                    <div>
                      <p className="text-[12px] font-semibold text-slate-700">
                        Featured entry
                      </p>

                      <p className="mt-0.5 text-[10px] text-slate-500">
                        Give this information higher priority.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={
                        form.is_featured
                      }
                      onChange={(event) =>
                        update(
                          "is_featured",
                          event.target.checked,
                        )
                      }
                      className="size-4 accent-indigo-500"
                    />
                  </label>

                  <label>
                    <span className={labelClass}>
                      Sort order
                    </span>

                    <input
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={(event) =>
                        update(
                          "sort_order",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </section>
            </div>
          </div>

          </fieldset>
          {/* FOOTER */}
          <footer className="flex items-center justify-between border-t border-[#edf0f5] bg-slate-50/70 px-6 py-3.5">
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Entries are saved as draft until you publish them.
            </p>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-[12px] font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || busy}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500 px-5 text-[12px] font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <LoaderCircle
                    className="animate-spin"
                    size={14}
                  />
                ) : (
                  <Save size={14} />
                )}

                {saving
                  ? "Saving..."
                  : entry
                    ? "Save changes"
                    : "Save entry"}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
