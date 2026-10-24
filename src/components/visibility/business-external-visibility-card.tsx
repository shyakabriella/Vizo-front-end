"use client";

import {
  Brain,
  CircleAlert,
  Globe2,
  LoaderCircle,
  MapPin,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  getBusinessExternalVisibility,
  getBusinessExternalVisibilityError,
} from "@/services/business-external-visibility.service";
import type {
  BusinessExternalVisibility,
  QueryVisibilityRow,
} from "@/types/business-external-visibility";

interface BusinessExternalVisibilityCardProps {
  businessId: string;
}

function statusLabel(status: string | null): string {
  if (!status) {
    return "Not available";
  }

  switch (status) {
    case "strong":
      return "Strong";
    case "good":
      return "Good";
    case "developing":
      return "Developing";
    case "weak":
      return "Needs growth";
    case "not_configured":
      return "Not configured";
    default:
      return status.replaceAll("_", " ");
  }
}

function googleStatusLabel(status: string): string {
  switch (status) {
    case "visible":
      return "Visible";
    case "no_query_data":
      return "No query data yet";
    case "query_data_without_impressions":
      return "No impressions yet";
    default:
      return status.replaceAll("_", " ");
  }
}

function aiStatusLabel(status: string): string {
  switch (status) {
    case "mentioned":
      return "Mentioned";
    case "not_mentioned":
      return "Not mentioned";
    case "not_checked":
      return "Not checked yet";
    default:
      return status.replaceAll("_", " ");
  }
}

function gapLabel(gap: string): string {
  switch (gap) {
    case "visible_google_and_ai":
      return "Visible on Google and AI";
    case "visible_google":
      return "Visible on Google";
    case "visible_ai":
      return "Visible in AI";
    case "strong_match_no_external_evidence":
      return "Visibility gap";
    case "strong_match_checks_pending":
      return "Checks pending";
    case "relevance_needs_work":
      return "Relevance needs work";
    default:
      return gap.replaceAll("_", " ");
  }
}

function formatDate(value: string | null): string {
  if (!value) {
    return "Not available";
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

function SignalCard({
  title,
  score,
  maxScore = 100,
  status,
  icon: Icon,
}: {
  title: string;
  score: number | null;
  maxScore?: number;
  status: string | null;
  icon: typeof SearchCheck;
}) {
  const percentage =
    score === null || maxScore <= 0
      ? 0
      : Math.min(100, Math.round((score / maxScore) * 100));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
          <Icon size={19} />
        </div>

        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-black capitalize text-slate-600">
          {statusLabel(status)}
        </span>
      </div>

      <p className="mt-4 text-sm font-bold text-slate-500">{title}</p>

      <div className="mt-2 flex items-end gap-2">
        <span className="text-4xl font-black tracking-tight text-slate-950">
          {score === null ? "—" : score}
        </span>

        <span className="pb-1 text-sm font-bold text-slate-400">
          / {maxScore}
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-blue-600"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

function QueryRow({ row }: { row: QueryVisibilityRow }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="break-words font-black text-slate-950">{row.query}</p>

          <p className="mt-1 text-xs font-semibold text-slate-400">
            Vizo relevance {row.relevance.score}/100
          </p>
        </div>

        <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">
          {gapLabel(row.visibility_gap)}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            Google
          </p>

          <p className="mt-1 text-sm font-black text-slate-800">
            {googleStatusLabel(row.google.status)}
          </p>

          <p className="mt-1 text-xs font-semibold text-slate-500">
            {row.google.impressions} impressions · {row.google.clicks} clicks
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            AI
          </p>

          <p className="mt-1 text-sm font-black text-slate-800">
            {aiStatusLabel(row.ai.status)}
          </p>

          <p className="mt-1 text-xs font-semibold text-slate-500">
            {row.ai.website_cited ? "Website cited" : "Website not cited"}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            Last evidence
          </p>

          <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">
            Google: {formatDate(row.google.last_synced_at)}
          </p>

          <p className="text-xs font-semibold leading-5 text-slate-600">
            AI: {formatDate(row.ai.last_checked_at)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function BusinessExternalVisibilityCard({
  businessId,
}: BusinessExternalVisibilityCardProps) {
  const [visibility, setVisibility] =
    useState<BusinessExternalVisibility | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    async (refresh = false) => {
      try {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const result = await getBusinessExternalVisibility(businessId);

        setVisibility(result);
      } catch (requestError) {
        setError(
          getBusinessExternalVisibilityError(
            requestError,
            "Unable to load the External Visibility Engine.",
          ),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [businessId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Analysing external visibility...
        </div>
      </section>
    );
  }

  if (!visibility) {
    return (
      <section className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-6">
        <p className="font-black text-red-900">
          External visibility unavailable
        </p>

        <p className="mt-2 text-sm leading-6 text-red-700">
          {error || "Please try again."}
        </p>

        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-black text-white"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </section>
    );
  }

  const {
    relevance,
    search_intent_relevance: searchIntent,
    location_confidence: location,
    external_prominence: prominence,
    query_visibility_matrix: matrix,
  } = visibility.signals;

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-600">
              <Globe2 size={22} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-950">
                  External Visibility
                </h2>

                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700">
                  Visibility Engine
                </span>
              </div>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                Compare how strongly this business matches target searches with
                the external evidence currently seen from Google and monitored
                AI systems.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void load(true)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-violet-300 hover:text-violet-700 disabled:opacity-50"
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} size={16} />
            {refreshing ? "Refreshing..." : "Refresh analysis"}
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="p-5 sm:p-7">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 shrink-0 text-amber-700" size={20} />

            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">
                Main diagnosis
              </p>

              <p className="mt-2 font-black text-slate-950">
                {visibility.diagnosis.top_problem ??
                  "External visibility signals are currently healthy."}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SignalCard
            title="General relevance"
            score={relevance.score}
            maxScore={relevance.max_score}
            status={relevance.status}
            icon={SearchCheck}
          />

          <SignalCard
            title="Search intent relevance"
            score={searchIntent.score}
            maxScore={searchIntent.max_score}
            status={searchIntent.status}
            icon={Target}
          />

          <SignalCard
            title="Location confidence"
            score={location.score}
            maxScore={location.max_score}
            status={location.status}
            icon={MapPin}
          />

          <SignalCard
            title="External prominence"
            score={prominence.score}
            maxScore={prominence.max_score}
            status={prominence.status}
            icon={ShieldCheck}
          />
        </div>

        <div className="mt-7">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.16em] text-violet-600">
                Query visibility
              </p>

              <h3 className="mt-2 text-lg font-black text-slate-950">
                Search-by-search visibility evidence
              </h3>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                A strong Vizo match does not mean Google or AI already surfaces
                the business. These rows keep those signals separate.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-black">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                {matrix.summary.total_queries} targets
              </span>

              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-blue-700">
                {matrix.summary.google_visible_queries} Google visible
              </span>

              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-violet-700">
                {matrix.summary.ai_mentioned_queries} AI mentioned
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-3">
            {matrix.queries.map((row) => (
              <QueryRow key={row.query} row={row} />
            ))}
          </div>
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {matrix.summary.visible_anywhere}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Queries visible externally
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {matrix.summary.strong_match_no_external_evidence}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Strong matches with visibility gaps
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {prominence.verified_citations}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Verified external citations
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              <Brain size={18} className="text-slate-500" />

              <p className="text-2xl font-black text-slate-950">
                {visibility.signals.visibility_evidence.ai.mentioned_queries}
              </p>
            </div>

            <p className="mt-1 text-xs font-bold text-slate-500">
              AI query mentions
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm leading-6 text-slate-600">{matrix.note}</p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            {visibility.disclaimer}
          </p>
        </div>
      </div>
    </section>
  );
}
