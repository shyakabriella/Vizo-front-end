"use client";

import { LoaderCircle, Sparkles } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { ResearchSources, useKnowledgeError } from "./knowledge-research";
import { KnowledgeEvidenceReview } from "./knowledge-evidence-review";
import { generateKnowledgeField, researchFromError, missingAnswerInformation } from "@/services/knowledge.service";
import type { KnowledgeResearch, AnswerClassification, KnowledgeAction, KnowledgeFieldInput } from "@/types/knowledge";

const actions = [
  ["improve", "Improve writing"],
  ["fix_grammar", "Fix grammar"],
  ["shorten", "Make shorter"],
  ["expand", "Make more detailed"],
  ["professional", "Make more professional"],
  ["regenerate", "Regenerate"],
] as const;

interface Props {
  businessId: string;
  web: boolean;
  setWeb: (value: boolean) => void;
  guidance: string;
  setGuidance: (value: string) => void;
  entryId?: string;
  input: Omit<KnowledgeFieldInput, "action">;
  onAccept: (value: string, classification?: AnswerClassification) => void;
}

export function KnowledgeFieldAI({ businessId, entryId, input, onAccept, web, setWeb, guidance, setGuidance }: Props) {
  const { mode, current = "", context = "" } = input;
  const label = mode[0].toUpperCase() + mode.slice(1);
  const populated = Boolean(current.trim());
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState("");
  const [classification, setClassification] = useState<AnswerClassification>();
  const [missing, setMissing] = useState("");
  const [facts, setFacts] = useState(input.details ?? "");
  const [classifying, setClassifying] = useState(false);
  const [research, setResearch] = useState<KnowledgeResearch>();
  const {error, waiting, clear, report} = useKnowledgeError();
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => pending.current?.abort(), []);

  async function run(
    action: KnowledgeAction,
    confirmedFacts?: string,
  ) {
    if (pending.current || waiting) return;
    setMenu(false);
    clear();
    const previousResearch = research;
    setResearch(undefined);
    const classify = mode === "answer" && action === "generate" && !entryId;
    if (mode === "answer" && action === "generate" && !context.trim()) {
      report(new Error("Enter a customer question first."));
      return;
    }
    if (current.length > 4000 || (!populated && context.length > 4000)) {
      report(new Error("AI accepts up to 4,000 characters per field. You can still edit manually."));
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setClassifying(classify);
    setPreview("");
    setClassification(undefined);
    try {
      const payload = classify
        ? { type: input.type, language: input.language, mode, action, context, classify: true, research: true, web, ...(web ? {guidance: guidance.trim()} : {}), details: (confirmedFacts ?? facts).trim() }
        : populated
        ? { type: input.type, language: input.language, mode, action, current }
        : { ...input, action };
      if (classify && confirmedFacts !== undefined) {
        if (!confirmedFacts.trim() || confirmedFacts.length > 2000) {
          throw new Error("Confirm valid business information before generating.");
        }
        Object.assign(payload, {
          web: false,
          details: confirmedFacts.trim(),
        });
        if ("guidance" in payload) {
          delete payload.guidance;
        }
      }

      const suggestion = await generateKnowledgeField(businessId, entryId, payload, controller.signal);
      if (controller.signal.aborted) return;
      setMissing("");

      if (confirmedFacts !== undefined && suggestion.classification) {
        setResearch(previousResearch);
        setClassification({
          ...suggestion.classification,
          research: suggestion.classification.research,
        });
        setPreview(suggestion.text);
        return;
      }

      if (suggestion.classification && !current && !input.category) {
        onAccept(suggestion.text, suggestion.classification);
      } else {
        setResearch(suggestion.classification?.research);
        setClassification(suggestion.classification);
        setPreview(suggestion.text);
      }
    } catch (reason) {
      if (controller.signal.aborted) return;
      const prompt = classify && missingAnswerInformation(reason);
      setResearch(
        researchFromError(reason) ?? previousResearch
      );
      if (prompt) setMissing(prompt);
      else report(reason);
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div className="text-xs" onKeyDown={event => {
      if (event.key === "Escape") setMenu(false);
    }}>
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-1 sm:flex sm:gap-x-2">
        <label htmlFor={`knowledge-${mode}`} className="font-semibold text-slate-700">{label}</label>
        <span className="col-span-2 row-start-2 text-[10px] text-slate-400">{current.length}/{mode === "question" ? 2000 : mode === "title" ? 255 : 50000}</span>
        <button type="button" disabled={busy || waiting} aria-label={`Generate with AI for ${label}`}
          aria-expanded={populated ? menu : undefined}
          className="ml-auto inline-flex items-center gap-1 rounded px-1 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-60"
          onClick={() => populated ? setMenu(!menu) : void run("generate")}>
          {busy ? <LoaderCircle size={13} className="animate-spin" /> : <Sparkles size={13} />}
          {busy ? "Generating…" : "Generate with AI"}
        </button>
      </div>
      {mode === "answer" && !entryId && <div className="my-2 space-y-1">
        <label className="flex items-start gap-2 text-slate-600">
          <input type="checkbox" className="mt-0.5 accent-indigo-600" checked={web} disabled={busy}
            onChange={event => { setWeb(event.target.checked); setResearch(undefined); setPreview(""); }} />
          Search the web for additional business information
        </label>
        {web && <label className="block text-slate-600">Research instructions (optional)
          <textarea rows={2} maxLength={300} disabled={busy} value={guidance}
            placeholder="Check the official menu and compare delivery prices."
            onChange={event => setGuidance(event.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-200 p-2" />
          Use public information only. Instructions guide research and do not confirm facts.
        </label>}
      </div>}
      {busy && classifying && <p role="status" className="text-indigo-700">{web ? "Checking business information and researching public sources as needed…" : "Generating answer and classification..."}</p>}
      <ResearchSources research={research} />

      {mode === "answer" &&
        research?.answer_evidence &&
        !preview && (
          <KnowledgeEvidenceReview
            key={JSON.stringify(research.answer_evidence)}
            evidence={research.answer_evidence}
            busy={busy || waiting}
            onConfirm={value => {
              setFacts(value);
              void run("generate", value);
            }}
          />
        )}
      {missing && <div className="my-2 space-y-2">
        <label className="block font-medium text-slate-700">
          {missing}
          <textarea maxLength={2000} rows={2} value={facts} disabled={busy}
            onChange={event => setFacts(event.target.value)}
            placeholder="Add confirmed public details only"
            className="mt-1 block w-full rounded-lg border border-slate-200 p-2 font-normal" />
        </label>
        <button type="button" className="font-semibold text-indigo-700 disabled:opacity-50"
          disabled={waiting || busy || !facts.trim()} onClick={() => void run("generate")}>Generate answer again</button>
      </div>}
      {menu && <div role="group" aria-label={`${label} AI actions`} className="mt-1 grid grid-cols-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm sm:grid-cols-2">
        {mode === "answer" && !entryId && (
          <button type="button" className="rounded px-2 py-2 text-left text-indigo-700 hover:bg-indigo-50"
            onClick={() => void run("generate")}>Generate answer and classification</button>
        )}
        {actions.map(([action, name]) =>
          action === "expand" && (mode === "title" || mode === "question") ? null :
          <button type="button" key={action} onClick={() => void run(action)}
            className="rounded px-2 py-2 text-left text-slate-700 hover:bg-indigo-50 hover:text-indigo-700">{name}</button>)}
      </div>}
      {error && <p role="alert" className="my-1 text-red-600">{error}</p>}
      {preview && <div className="my-2 rounded-lg bg-indigo-50 p-3 text-slate-700">
        <p className="font-semibold">Review suggested {mode}</p>
        {classification && <p className="mt-1">FAQ · Category: {classification.category}</p>}
        <p role="status" className="my-2 whitespace-pre-wrap break-words leading-5">{preview}</p>
        <div className="flex flex-wrap gap-3 font-semibold text-indigo-700">
          <button type="button" disabled={busy} onClick={() => { setPreview(""); onAccept(preview, classification); }}>Accept</button>
          <button type="button" disabled={busy} onClick={() => void run(populated && !classification ? "regenerate" : "generate")}>Try again</button>
          <button type="button" disabled={busy} onClick={() => setPreview("")}>Discard</button>
        </div>
      </div>}
    </div>
  );
}
