"use client";

import {
  Bot,
  CircleAlert,
  Globe2,
  LoaderCircle,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  getAiVisibility,
  getAiVisibilityError,
} from "@/services/ai-visibility.service";
import type {
  AiVisibilityData,
  AiVisibilityProviderSummary,
} from "@/types/ai-visibility";

interface AiVisibilityCardProps {
  businessId: string;
}

function formatDate(value: string | null): string {
  if (!value) {
    return "Not checked yet";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatRate(value: number): string {
  return `${Number(value || 0).toFixed(0)}%`;
}

function statusLabel(status: string): string {
  switch (status) {
    case "completed":
      return "Completed";

    case "quota_limited":
      return "Quota limited";

    case "partial":
      return "Partial";

    case "running":
      return "Running";

    case "failed":
      return "Failed";

    case "not_run":
      return "Not run yet";

    default:
      return status.replaceAll("_", " ");
  }
}

function statusClasses(status: string): string {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700";

    case "quota_limited":
      return "bg-amber-50 text-amber-700";

    case "partial":
      return "bg-amber-50 text-amber-700";

    case "running":
      return "bg-blue-50 text-blue-700";

    case "failed":
      return "bg-red-50 text-red-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

export function AiVisibilityCard({ businessId }: AiVisibilityCardProps) {
  const [data, setData] = useState<AiVisibilityData | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getAiVisibility(businessId);

      setData(result);
    } catch (requestError) {
      setError(
        getAiVisibilityError(requestError, "Unable to load AI visibility."),
      );
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Loading AI visibility...
        </div>
      </section>
    );
  }

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Sparkles size={22} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-950">
                  AI Visibility
                </h2>

                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700">
                  AI discovery monitoring
                </span>
              </div>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                Measures whether AI systems mention your business when customers
                search for services like yours.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}
      </div>

      {!data ? (
        <div className="p-5 sm:p-7">
          <p className="text-sm font-semibold text-slate-500">
            No AI visibility information is available.
          </p>
        </div>
      ) : (
        <div className="p-5 sm:p-7">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ProviderCard
              title="Gemini Native"
              description="Does Gemini already know your business from its existing model knowledge?"
              icon="native"
              provider={data.providers.gemini_native}
            />

            <ProviderCard
              title="Gemini Search"
              description="Does Gemini find your business when using live Google Search?"
              icon="search"
              provider={data.providers.gemini_google_search}
            />

            <ProviderCard
              title="OpenAI Web Search"
              description="Does OpenAI find and cite your business using live web search?"
              icon="web"
              provider={data.providers.openai_web_search}
            />

            <ProviderCard
              title="Tavily Web Search"
              description="Does an independent live web search find your business and official website?"
              icon="web"
              provider={data.providers.tavily_web_search}
            />
          </div>

          <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex gap-3">
              <CircleAlert
                className="mt-0.5 shrink-0 text-blue-600"
                size={18}
              />

              <p className="text-sm leading-6 text-blue-800">
                AI Visibility is different from the Vizo audit score. A complete
                Vizo profile improves discoverability, but external AI providers
                decide which businesses they mention or cite.
              </p>
            </div>
          </div>

          <div className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-black text-slate-950">
                  Customer discovery queries
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  These are the searches Vizo uses to measure whether customers
                  can discover your business through AI.
                </p>
              </div>

              <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700">
                {data.queries.total} queries
              </span>
            </div>

            {data.queries.items.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-200 p-5 text-sm font-semibold text-slate-500">
                No AI discovery queries have been generated yet.
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {data.queries.items.slice(0, 10).map((query) => (
                  <div
                    key={query.id}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200 p-4"
                  >
                    <Search
                      className="mt-0.5 shrink-0 text-slate-400"
                      size={17}
                    />

                    <div>
                      <p className="font-bold text-slate-900">{query.query}</p>

                      {query.intent && (
                        <p className="mt-1 text-xs font-semibold text-slate-400">
                          {query.intent.replaceAll("_", " ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {data.recent_runs.length > 0 && (
            <div className="mt-8">
              <h3 className="font-black text-slate-950">Recent AI checks</h3>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Provider</th>

                      <th className="px-4 py-3">Status</th>

                      <th className="px-4 py-3">Score</th>

                      <th className="px-4 py-3">Mentioned</th>

                      <th className="px-4 py-3">Cited</th>

                      <th className="px-4 py-3">Checked</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.recent_runs.slice(0, 8).map((run) => (
                      <tr key={run.id} className="border-t border-slate-100">
                        <td className="px-4 py-4 font-black text-slate-900">
                          {run.provider_label}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClasses(
                              run.display_status,
                            )}`}
                          >
                            {statusLabel(run.display_status)}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-black text-slate-900">
                          {run.successful_checks === 0
                            ? "N/A"
                            : run.score === null
                              ? "—"
                              : `${run.score}/100`}
                        </td>

                        <td className="px-4 py-4 text-slate-700">
                          {run.successful_checks === 0
                            ? "N/A"
                            : `${run.mentioned_queries}/${run.successful_checks}`}
                        </td>

                        <td className="px-4 py-4 text-slate-700">
                          {run.mode === "native"
                            ? "N/A"
                            : `${run.cited_queries}/${run.successful_checks}`}
                        </td>

                        <td className="px-4 py-4 text-slate-500">
                          {formatDate(run.completed_at ?? run.started_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ProviderCard({
  title,
  description,
  provider,
  icon,
}: {
  title: string;
  description: string;
  provider: AiVisibilityProviderSummary;
  icon: "native" | "search" | "web";
}) {
  const run = provider.run;

  const Icon = icon === "native" ? Bot : icon === "search" ? Search : Globe2;

  if (!provider.available || !run) {
    return (
      <div className="rounded-2xl border border-slate-200 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
            <Icon size={19} />
          </div>

          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-600">
            Not run yet
          </span>
        </div>

        <h3 className="mt-4 font-black text-slate-950">{title}</h3>

        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
          <Icon size={19} />
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClasses(
            run.display_status,
          )}`}
        >
          {statusLabel(run.display_status)}
        </span>
      </div>

      <h3 className="mt-4 font-black text-slate-950">{title}</h3>

      <p className="mt-1 text-xs font-semibold text-slate-400">
        {run.model ?? "Provider model"}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <MiniMetric
          label="Score"
          value={
            run.successful_checks === 0
              ? "N/A"
              : run.score === null
                ? "—"
                : `${run.score}/100`
          }
        />

        <MiniMetric
          label="Mention rate"
          value={
            run.successful_checks === 0 ? "N/A" : formatRate(run.mention_rate)
          }
        />

        <MiniMetric
          label="Mentioned"
          value={
            run.successful_checks === 0
              ? "N/A"
              : `${run.mentioned_queries}/${run.successful_checks}`
          }
        />

        <MiniMetric
          label={run.mode === "native" ? "Citations" : "Citation rate"}
          value={
            run.mode === "native" || run.successful_checks === 0
              ? "N/A"
              : formatRate(run.citation_rate)
          }
        />
      </div>

      {run.quota_limited && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-bold leading-5 text-amber-800">
            Provider quota was reached. The visibility score only uses the
            checks that completed successfully.
          </p>
        </div>
      )}

      <p className="mt-4 text-xs font-semibold text-slate-400">
        Last checked {formatDate(run.completed_at ?? run.started_at)}
      </p>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-lg font-black text-slate-950">{value}</p>
    </div>
  );
}
