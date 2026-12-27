"use client";

import { useCallback, useState } from "react";
import { getVisibilityGrowth } from "@/services/visibility-growth.service";
import type { VisibilityGrowthCycle, VisibilityGrowthMetrics, VisibilityProviderPoint } from "@/types/visibility-growth";
import { button, Feedback, field, Panel, useRequest } from "./ui";

const providers = {
  gemini_native: "Gemini native",
  gemini_google_search: "Gemini with Google Search",
  openai_web_search: "OpenAI web search",
  tavily_web_search: "Tavily web search",
} satisfies Record<keyof VisibilityGrowthCycle["providers"], string>;

const metrics = {
  business_website_impressions: "Business website Google impressions",
  business_website_clicks: "Business website Google clicks",
  google_impressions: "Legacy Vizo business-page Google impressions",
  google_clicks: "Legacy Vizo business-page Google clicks",
  google_total_impressions: "Vizo Directory Google impressions",
  google_total_clicks: "Vizo Directory Google clicks",
  verified_authority_score: "Verified authority score",
  verified_authority_citations: "Verified citations",
  external_presence_candidates: "External presence candidates",
  visibility_gaps: "Visibility gaps",
  growth_actions: "Recorded recommended actions",
} satisfies Partial<Record<keyof VisibilityGrowthMetrics, string>>;

function value(number: number | null | undefined, unit = "") {
  return number == null ? "Unavailable" : `${number.toLocaleString(undefined, { maximumFractionDigits: 2 })}${unit}`;
}

function date(timestamp: string | null | undefined) {
  return timestamp ? new Date(timestamp).toLocaleDateString() : "Unavailable";
}

function rate(numerator: number | null | undefined, denominator: number | null | undefined) {
  if (numerator == null || denominator == null || denominator <= 0 || numerator < 0 || numerator > denominator) return null;
  return 100 * numerator / denominator;
}

function mentionRate(point: VisibilityProviderPoint | null | undefined) {
  return rate(point?.mentioned_queries, point?.successful_checks);
}

export function SeoHistory({ business }: { business: string }) {
  const [limit, setLimit] = useState(12);
  const [refresh, setRefresh] = useState(0);
  const [provider, setProvider] = useState<keyof typeof providers>("gemini_native");
  const load = useCallback(async (signal: AbortSignal) => {
    const data = await getVisibilityGrowth(business, { signal, limit });
    if (data.business.id !== business) throw new Error("Visibility history returned for a different business.");
    return { data, refresh };
  }, [business, limit, refresh]);
  const result = useRequest(load);
  const data = result?.value?.data;
  const providerCycles = data?.has_history ? data.history : data?.recent_cycles ?? [];
  const previous = data?.previous?.providers[provider];
  const latest = data?.latest?.providers[provider];
  const before = mentionRate(previous);
  const after = mentionRate(latest);
  const delta = before != null && after != null ? after - before : null;
  const sampleSizeChanged = delta !== null && previous?.successful_checks !== latest?.successful_checks;
  const summary = data?.changes?.summary;
  const comparableMetrics = summary && summary.improved + summary.declined + summary.unchanged;
  const trend = data?.has_comparison && comparableMetrics
    ? data.trend
    : data?.has_history && !data.has_comparison ? "Baseline only" : "Unavailable";

  return <Panel title="Historical visibility">
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm font-medium">
        Recent cycles
        <select className={field} aria-label="Recent cycles" value={limit} onChange={(event) => setLimit(Number(event.target.value))}>
          {[6, 12, 26, 52].map((count) => <option key={count} value={count}>{count} cycles</option>)}
        </select>
      </label>
      <button className={button} type="button" onClick={() => setRefresh((current) => current + 1)}>Reload history</button>
    </div>
    {!result && <p role="status">Loading visibility history…</p>}
    <Feedback error={result?.error ?? null} />
    {data && <>
      <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Recorded cycles", data.cycle_count],
          ["Comparable cycles shown", data.historical_cycle_count],
          ["First baseline for this method", date(data.baseline?.measured_at)],
          ["Latest completed measurement", date(data.current?.measured_at)],
          ["Latest comparable measurement", date(data.latest?.measured_at)],
          ["Previous comparable measurement", date(data.previous?.measured_at)],
          ["Historical trend", trend],
        ].map(([label, detail]) => <div key={label} className="rounded border border-slate-200 p-3">
          <dt className="text-slate-600">{label}</dt><dd className="font-semibold capitalize">{detail}</dd>
        </div>)}
      </dl>
      <p className="text-sm text-slate-600">{data.note}</p>
      {providerCycles.length > 0 && <div className="space-y-4">
        <label className="grid w-fit gap-1 text-sm font-medium">
          AI measurement mode
          <select className={field} aria-label="AI measurement mode" value={provider} onChange={(event) => setProvider(event.target.value as keyof typeof providers)}>
            {Object.entries(providers).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </label>
        <p className="text-sm text-slate-600">Mention rates use successful queries. Coverage uses requested queries. Sample sizes and coverage can vary between dates. Each mode is shown separately.</p>
        <p className="text-sm">Mention rate change since previous comparable cycle: {delta == null ? "Unavailable" : `${delta > 0 ? "+" : ""}${value(delta, " percentage points")}`}</p>
        {sampleSizeChanged && <p className="text-sm text-slate-600">
          Sample size changed from {previous?.successful_checks} to {latest?.successful_checks} successful queries.
        </p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm [&_td]:p-2 [&_th]:p-2">
            <caption className="text-left font-semibold">{providers[provider]} {data.has_history ? "history" : "recent attempts"}</caption>
            <thead><tr>{["Measurement date", "Visibility score", "Mention rate", "Mentions", "Successful", "Failed", "Requested", "Coverage", "Status"].map((item) => <th key={item} scope="col">{item}</th>)}</tr></thead>
            <tbody>{providerCycles.map((cycle) => {
              const point = cycle.providers[provider];
              const mentions = mentionRate(point);
              return <tr className="border-t border-slate-200" key={cycle.cycle_id}>
                <th scope="row">{date(cycle.measured_at)}</th>
                <td>{value(point?.score)}</td>
                <td><span>{value(mentions, "%")}</span>{mentions != null &&
                  <div aria-hidden="true" className="mt-1 h-2 w-24 rounded bg-slate-100">
                    <div className="h-full rounded bg-indigo-600" style={{ width: `${mentions}%` }} />
                  </div>}
                </td>
                <td>{value(point?.mentioned_queries)}</td>
                <td>{value(point?.successful_checks)}</td>
                <td>{value(point?.failed_checks)}</td>
                <td>{value(point?.requested_queries)}</td>
                <td>{value(rate(point?.successful_checks, point?.requested_queries), "%")}</td>
                <td>{point?.quota_limited ? "Quota limited" : point?.status ?? "Unavailable"}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </div>}
      {(data.current || data.latest) && <div className="overflow-x-auto">
        <table className="w-full text-left text-sm [&_td]:p-2 [&_th]:p-2">
          <caption className="text-left font-semibold">Recorded search, authority and growth signals</caption>
          <thead><tr><th scope="col">Signal</th><th scope="col">Current</th><th scope="col">Latest comparable</th><th scope="col">Previous comparable</th></tr></thead>
          <tbody>{(Object.entries(metrics) as [keyof typeof metrics, string][]).map(([key, label]) => <tr key={key} className="border-t border-slate-200">
            <th scope="row">{label}</th>
            <td>{value(data.current?.metrics[key])}</td>
            <td>{value(data.latest?.metrics[key])}</td>
            <td>{value(data.previous?.metrics[key])}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      {data.current_recommended_actions != null && <details className="text-sm">
        <summary className="cursor-pointer font-semibold">Recommended actions from the latest completed measurement</summary>
        {data.current_recommended_actions.length === 0 ? <p className="mt-2">No actions were recorded.</p> :
          <ul className="mt-2 space-y-3">
            {data.current_recommended_actions.map((action, index) => <li key={`${action.title}-${index}`}>
              <p className="font-medium">{action.title}{action.priority && ` · ${action.priority}`}</p>
              {action.description && <p className="text-slate-600">{action.description}</p>}
            </li>)}
          </ul>}
      </details>}
      {data.recent_cycles.length > 0 && <details className="text-sm">
        <summary className="cursor-pointer font-semibold">Recent measurement attempts</summary>
        <ul className="mt-2 space-y-1">
          {data.recent_cycles.map((cycle) => <li key={cycle.cycle_id}>
            {date(cycle.measured_at)} · {cycle.trigger} · {cycle.status}
          </li>)}
        </ul>
      </details>}
    </>}
  </Panel>;
}
