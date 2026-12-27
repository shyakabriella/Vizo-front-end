"use client";

import axios from "axios";
import { useEffect, useRef, useState } from "react";
import type { KnowledgeResearch } from "@/types/knowledge";
import { getApiErrorMessage } from "@/lib/api";

export function useKnowledgeError() {
  const [message, setMessage] = useState("");
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(n => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  function report(error: unknown) {
    const response = axios.isAxiosError(error) ? error.response : undefined;
    const code = response?.data?.error?.code;
    const retry = Number(response?.data?.error?.retry_after ?? response?.headers?.["retry-after"]);
    if (Number.isFinite(retry) && retry > 0) setRemaining(Math.ceil(retry));
    setMessage(response?.status === 429 && !code ? "The API request limit was reached. Please retry later."
      : code === "plan_limit_reached" ? "Your plan’s knowledge entry limit has been reached."
      : getApiErrorMessage(error, "AI is unavailable. Edit manually or retry."));
  }
  const time = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
    .map(n => String(n).padStart(2, "0")).join(":");
  return { error: remaining ? message + " Retry in " + time : message, waiting: remaining > 0,
    clear: () => setMessage(""), report };
}

function https(url: string | null) {
  if (!url) return;
  try {
    const link = new URL(url);
    if (link.protocol === "https:" && !link.username && !link.password) return url;
  } catch { return; }
}

// Render only inert text and safe presentation elements in an isolated style scope.
function Suggestions({ html }: { html: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const root = node.shadowRoot ?? node.attachShadow({ mode: "open" });
    const template = document.createElement("template");
    template.innerHTML = html;
    for (const element of Array.from(template.content.querySelectorAll("*"))) {
      if (!/^(div|style|a|span|svg|g|path|circle|p|br|rect)$/i.test(element.tagName) ||
          (element.tagName === "STYLE" && /url\s*\(|@import|\\/i.test(element.textContent ?? ""))) {
        element.remove();
        continue;
      }
      for (const attr of Array.from(element.attributes)) {
        if (attr.name === "href" && element.tagName === "A" && https(attr.value)) continue;
        if (!/^(class|width|height|viewBox|d|fill|title|role|aria-label|cx|cy|r)$/i.test(attr.name)
          || /url\s*\(/i.test(attr.value)) element.removeAttribute(attr.name);
      }
      if (element.tagName === "A") {
        element.setAttribute("target", "_blank");
        element.setAttribute("rel", "noopener noreferrer");
      }
    }
    root.replaceChildren(template.content);
  }, [html]);
  return <div ref={host} className="max-w-full overflow-x-auto" />;
}

export function ResearchSources({ research }: { research?: KnowledgeResearch }) {
  if (!research) return null;
  const search = research.search;
  return <div className="my-2 min-w-0 space-y-1 text-xs leading-5 text-slate-600">
    {Boolean(research.provider_attempts?.length) && (
      <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-2">
        <p className="font-semibold text-indigo-800">
          AI research providers
        </p>
        <p className="mt-1">
          Attempted: {research.provider_attempts?.map(provider =>
            provider === "tavily" ? "Tavily" :
            provider === "gemini" ? "Gemini" : provider
          ).join(" → ")}
        </p>
        {research.research_provider && (
          <p>
            Research provider: {
              research.research_provider === "tavily"
                ? "Tavily"
                : research.research_provider === "gemini"
                  ? "Gemini"
                  : research.research_provider
            }
          </p>
        )}
      </div>
    )}
    {research.warnings.map((warning, i) => <p key={i} className="text-amber-800">{warning}</p>)}
    {research.conflicts.length > 0 && <p className="font-semibold text-red-700">Conflicting information. Confirm the correct values below.</p>}
    <details open={Boolean(search || research.conflicts.length)} className="rounded-lg border border-slate-200 px-3 py-2">
      <summary className="cursor-pointer font-semibold text-indigo-700">Research sources</summary>
      <p className="mt-1 text-slate-500">{research.status.replaceAll("_", " ")} · {new Date(research.retrieved_at).toLocaleString()}{research.cached && " · Cached evidence"}</p>
      {research.sources.map((s, i) => <div key={i} className="mt-2 break-words border-t border-slate-100 pt-2">
        {https(s.url) ? <a href={https(s.url)} className="font-medium text-indigo-700 underline" target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}
        <p>{s.type.replaceAll("_", " ")} · {s.identity} · {new Date(s.retrieved_at).toLocaleString()}</p>
        <p>{s.information}</p>
      </div>)}
      {research.conflicts.map((item, i) => <p className="text-amber-800" key={i}>{item}</p>)}
      {search && <section className="mt-3 space-y-2 border-t pt-2">
        <h4 className="font-semibold">Google Search · verify business identity</h4>
        <p className="whitespace-pre-wrap break-words">{search.text}</p>
        {search.links.map((link, i) => <a className="block break-words text-indigo-700 underline" key={i}
          href={https(link.url)} target="_blank" rel="noopener noreferrer">[{i+1}] {link.title}</a>)}
        <Suggestions html={search.suggestions} />
      </section>}
    </details>
  </div>;
}
