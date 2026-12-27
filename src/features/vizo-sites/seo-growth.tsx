"use client";

import {
  useRef,
  useState,
} from "react";

import {
  ArrowUpRight,
  ClipboardList,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

import type {
  GrowthRecommendations,
  GrowthAction,
  GrowthCategory,
} from "./seo-growth-contract";

import {
  field,
  Feedback,
} from "./ui";

interface Props {
  business: string;
  growth?: GrowthRecommendations;
  locked: boolean;
  onRefresh: () => Promise<void>;
}

const categories: Record<
  GrowthCategory,
  string
> = {
  measurement_quality: "Measurement quality",

  business_discovery: "Business discovery",

  competitor_research: "Competitor research",

  citation_quality: "Citation quality",

  external_presence: "External presence",
};

const providerLabels: Record<string, string> = {
  gemini_native: "Gemini Native Knowledge",

  gemini_google_search: "Gemini Google Search",

  openai_web_search: "OpenAI Web Search",

  tavily_web_search: "Tavily Web Search",
};

const priorities = {
  high: 0,
  medium: 1,
  low: 2,
};

function Evidence({
  action,
}: {
  action: GrowthAction;
}) {
  const evidence = action.evidence;

  const rows: Array<
    [string, string]
  > = [];

  if (evidence.provider) {
    rows.push([
      "Provider",
      providerLabels[evidence.provider]
        ?? evidence.provider,
    ]);
  }

  if (evidence.status) {
    rows.push([
      "Run status",
      evidence.status.replaceAll("_", " "),
    ]);
  }

  if (evidence.completed_at) {
    rows.push([
      "Measured at",
      new Date(
        evidence.completed_at
      ).toLocaleString(),
    ]);
  }

  if (evidence.requested_queries != null) {
    rows.push([
      "Requested queries",
      String(evidence.requested_queries),
    ]);
  }

  if (evidence.successful_checks != null) {
    rows.push([
      "Successful checks",
      String(evidence.successful_checks),
    ]);
  }

  if (evidence.coverage_percent !== undefined) {
    rows.push([
      "Measurement coverage",
      evidence.coverage_percent === null
        ? "Not measured"
        : `${evidence.coverage_percent}%`,
    ]);
  }

  if (evidence.mentioned_queries != null) {
    rows.push([
      "Recorded business mentions",
      String(evidence.mentioned_queries),
    ]);
  }

  if (evidence.mention_rate_percent != null) {
    rows.push([
      "Recorded mention rate",
      `${evidence.mention_rate_percent}%`,
    ]);
  }

  if (evidence.sampled_checks != null) {
    rows.push([
      "Sampled checks",
      String(evidence.sampled_checks),
    ]);
  }

  if (evidence.unverified_records != null) {
    rows.push([
      "Unverified citations",
      String(evidence.unverified_records),
    ]);
  }

  if (evidence.total_records != null) {
    rows.push([
      "Total citation records",
      String(evidence.total_records),
    ]);
  }

  if (
    evidence.external_reference_candidates != null
  ) {
    rows.push([
      "External reference candidates",
      String(
        evidence.external_reference_candidates
      ),
    ]);
  }

  return (
    <details className="rounded-md bg-slate-50 p-3">

      <summary className="cursor-pointer text-sm font-medium">
        View supporting evidence
      </summary>

      <dl className="mt-3 space-y-2 text-xs">

        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-2"
          >

            <dt className="text-slate-600">
              {label}
            </dt>

            <dd className="font-medium">
              {value}
            </dd>

          </div>
        ))}

      </dl>

      {evidence.candidate_names?.length ? (
        <div className="mt-3 space-y-1">

          <p className="text-xs font-medium">
            Recorded candidate names
          </p>

          <ul className="list-disc space-y-1 pl-5 text-xs">

            {evidence.candidate_names.map(
              (name, index) => (
                <li key={`${name}-${index}`}>
                  {name}
                </li>
              )
            )}

          </ul>

          <p className="text-xs text-slate-600">
            Candidate identities are unverified.
          </p>

        </div>
      ) : null}

      {evidence.run_id && (
        <p className="mt-3 break-all text-xs text-slate-500">
          Evidence reference: {evidence.run_id}
        </p>
      )}

      {evidence.independent_authority_confirmed
        === false && (
        <p className="mt-3 text-xs text-slate-600">
          Independent source ownership is not confirmed.
        </p>
      )}

    </details>
  );
}

export function SeoGrowth({
  business,
  growth,
  locked,
  onRefresh,
}: Props) {
  const operationLock = useRef(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [notice, setNotice] =
    useState("");

  const [priority, setPriority] =
    useState<"all" | "high" | "medium" | "low">(
      "all"
    );

  const [category, setCategory] =
    useState<GrowthCategory | "all">(
      "all"
    );

  const actions = growth?.actions ?? [];

  const filtered = actions
    .filter(
      (action) =>
        (
          priority === "all"
          || action.priority === priority
        )
        && (
          category === "all"
          || action.category === category
        )
    )
    .sort(
      (a, b) =>
        priorities[a.priority]
        - priorities[b.priority]
        || a.key.localeCompare(b.key)
    );

  async function refresh() {
    if (
      locked
      || refreshing
      || operationLock.current
    ) return;

    operationLock.current = true;

    setRefreshing(true);
    setError(null);
    setNotice("");

    try {
      await onRefresh();

      setNotice(
        "Recommendations refreshed using stored business evidence."
      );
    } catch {
      setError(
        "Unable to refresh growth recommendations."
      );
    } finally {
      operationLock.current = false;
      setRefreshing(false);
    }
  }

  return (
    <section className="space-y-5">

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex items-start gap-3">

          <div className="rounded-lg bg-slate-100 p-3">

            <TrendingUp size={22} />

          </div>

          <div className="min-w-0 flex-1">

            <h3 className="text-lg font-semibold">
              Business visibility growth plan
            </h3>

            <p className="mt-1 text-sm text-slate-600">
              Practical recommendations based on
              existing visibility and citation evidence.
            </p>

          </div>

        </div>

        <button
          type="button"
          className={field}
          disabled={locked || refreshing}
          onClick={() => void refresh()}
        >
          <RefreshCw
            size={15}
            className="mr-2 inline"
          />

          {refreshing
            ? "Refreshing…"
            : "Refresh plan"}
        </button>

      </div>

      <Feedback error={error} />

      {notice && (
        <p
          role="status"
          className="rounded-md bg-slate-50 p-3 text-sm"
        >
          {notice}
        </p>
      )}

      {!growth ? (
        <p className="rounded-lg bg-slate-50 p-4 text-sm">
          Business growth recommendations are unavailable
          from the current API.
        </p>
      ) : (
        <>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

            {[
              ["Recommended actions", actions.length],

              ["High priority", actions.filter(
                (item) => item.priority === "high"
              ).length],

              ["Medium priority", actions.filter(
                (item) => item.priority === "medium"
              ).length],

              ["Low priority", actions.filter(
                (item) => item.priority === "low"
              ).length],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-200 p-4"
              >

                <p className="text-xs text-slate-600">
                  {label}
                </p>

                <p className="mt-2 text-2xl font-semibold">
                  {value}
                </p>

              </div>
            ))}

          </div>

          <div className="grid gap-3 md:grid-cols-2">

            <label className="grid gap-1 text-sm">

              Priority

              <select
                className={field}
                aria-label="Priority"
                value={priority}
                onChange={(event) =>
                  setPriority(
                    event.target.value as
                      typeof priority
                  )
                }
              >

                <option value="all">
                  All priorities
                </option>

                <option value="high">
                  High priority
                </option>

                <option value="medium">
                  Medium priority
                </option>

                <option value="low">
                  Low priority
                </option>

              </select>

            </label>

            <label className="grid gap-1 text-sm">

              Recommendation category

              <select
                className={field}
                aria-label="Recommendation category"
                value={category}
                onChange={(event) =>
                  setCategory(
                    event.target.value as
                      typeof category
                  )
                }
              >

                <option value="all">
                  All categories
                </option>

                {Object.entries(
                  categories
                ).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}

              </select>

            </label>

          </div>

          {filtered.length ? (
            <div className="space-y-3">

              <p className="text-xs text-slate-500">
                Showing {filtered.length}
                {" "}of {actions.length} recommendations
              </p>

              {filtered.map((action) => (
                <article
                  key={action.key}
                  className="space-y-4 rounded-lg border border-slate-200 p-4"
                >

                  <div className="flex flex-wrap items-start justify-between gap-2">

                    <div className="min-w-0 flex-1">

                      <h4 className="font-semibold">
                        {action.title}
                      </h4>

                      <p className="mt-1 text-xs text-slate-500">
                        {categories[action.category]}
                      </p>

                    </div>

                    <span className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                      action.priority === "high"
                        ? "bg-amber-50 text-amber-900"
                        : "bg-slate-100 text-slate-700"
                    }`}>

                      {action.priority} priority

                    </span>

                  </div>

                  <div className="space-y-1">

                    <p className="text-xs font-medium text-slate-500">
                      Why this recommendation?
                    </p>

                    <p className="text-sm">
                      {action.reason}
                    </p>

                  </div>

                  <div className="space-y-1">

                    <p className="text-xs font-medium text-slate-500">
                      Recommended action
                    </p>

                    <p className="text-sm">
                      {action.recommendation}
                    </p>

                  </div>

                  <Evidence action={action} />

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">

                    <p className="text-xs text-slate-500">
                      Completion not verified
                    </p>

                    <a
                      href={`/dashboard/visibility-audit?business=${encodeURIComponent(business)}`}
                      className={`${field} inline-flex items-center gap-2 ${
                        locked
                          ? "pointer-events-none opacity-50"
                          : ""
                      }`}
                      aria-disabled={locked}
                      tabIndex={locked ? -1 : undefined}
                      onClick={(event) => {
                        if (locked) {
                          event.preventDefault();
                        }
                      }}
                    >

                      Review visibility workspace

                      <ArrowUpRight size={14} />

                    </a>

                  </div>

                </article>
              ))}

            </div>
          ) : (
            <div className="space-y-2 rounded-lg bg-slate-50 p-5 text-center">

              <ClipboardList
                size={24}
                className="mx-auto text-slate-500"
              />

              <p className="text-sm">
                {actions.length
                  ? "No recommendations match these filters."
                  : "No growth recommendations were generated from the available evidence."}
              </p>

              <p className="text-xs text-slate-600">
                This does not establish complete visibility
                or strong search performance.
              </p>

            </div>
          )}

        </>
      )}

      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4">

        <div className="flex items-center gap-2">

          <ShieldCheck size={18} />

          <h4 className="font-semibold">
            Evidence-based improvement
          </h4>

        </div>

        <p className="text-sm text-slate-600">
          These recommendations do not guarantee
          higher search rankings, customer traffic
          or AI mentions.
        </p>

        <p className="text-xs text-slate-500">
          Actions are advisory only. No business
          profiles, citations, websites or provider
          measurements are automatically modified.
        </p>

      </div>

    </section>
  );
}
