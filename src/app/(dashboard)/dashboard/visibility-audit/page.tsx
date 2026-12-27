"use client";

import {
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileCheck2,
  Globe2,
  Images,
  LoaderCircle,
  MapPin,
  RefreshCw,
  SearchCheck,
  Store,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Business } from "@/types/business";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

import { GoogleSearchConsoleCard } from "@/components/visibility/google-search-console-card";
import { AiVisibilityCard } from "@/components/visibility/ai-visibility-card";
import { BusinessExternalVisibilityCard } from "@/components/visibility/business-external-visibility-card";
import { BusinessAuthorityCard } from "@/components/visibility/business-authority-card";
import { BusinessDiscoverabilityGrowthCard } from "@/components/visibility/business-discoverability-growth-card";
import { GoogleVisibilityCard } from "@/components/visibility/google-visibility-card";
import { VisibilityActivityCard } from "@/components/visibility/visibility-activity-card";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  getBusinessAudit,
  getBusinessAuditError,
} from "@/services/business-audit.service";
import type {
  AuditPriority,
  AuditStatus,
  BusinessAudit,
  BusinessAuditCheck,
} from "@/types/business-audit";

const actionRoutes: Record<string, string> = {
  business_profile: "/dashboard/business-profile",
  locations: "/dashboard/locations",
  opening_hours: "/dashboard/opening-hours",
  offerings: "/dashboard/services",
  knowledge: "/dashboard/knowledge",
  media: "/dashboard/media",
  publication: "/dashboard/publication",
  installation: "/dashboard/website-connect",
};

const checkIcons: Record<string, typeof Store> = {
  business_profile: Store,
  locations: MapPin,
  opening_hours: Clock3,
  offerings: Store,
  knowledge: BookOpenText,
  media: Images,
  publication: FileCheck2,
  installation: Globe2,
};


type VisibilityView =
  | "readiness"
  | "google-search"
  | "google-visibility"
  | "ai"
  | "external"
  | "authority"
  | "growth"
  | "activity";

const visibilityViews: Array<{
  id: VisibilityView;
  label: string;
}> = [
  {
    id: "readiness",
    label: "Readiness",
  },
  {
    id: "google-search",
    label: "Google Search",
  },
  {
    id: "google-visibility",
    label: "Google visibility",
  },
  {
    id: "ai",
    label: "AI visibility",
  },
  {
    id: "external",
    label: "External web",
  },
  {
    id: "authority",
    label: "Authority",
  },
  {
    id: "growth",
    label: "Growth",
  },
  {
    id: "activity",
    label: "Activity",
  },
];

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function statusInformation(status: AuditStatus) {
  switch (status) {
    case "excellent":
      return {
        label: "Excellent readiness",
        description:
          "Your Vizo business information is complete, published and well prepared for discovery.",
        color: "text-emerald-700",
        background: "bg-emerald-50",
        border: "border-emerald-200",
        ring: "#10b981",
      };

    case "good":
      return {
        label: "Good readiness",
        description:
          "Your Vizo business information has a strong foundation, with a few readiness improvements remaining.",
        color: "text-blue-700",
        background: "bg-blue-50",
        border: "border-blue-200",
        ring: "#2563eb",
      };

    case "needs_improvement":
      return {
        label: "Readiness needs improvement",
        description:
          "Important business information is missing or has not yet been published in Vizo.",
        color: "text-amber-700",
        background: "bg-amber-50",
        border: "border-amber-200",
        ring: "#f59e0b",
      };

    default:
      return {
        label: "Low readiness",
        description:
          "Complete the recommended Vizo setup actions before judging external search or AI visibility.",
        color: "text-red-700",
        background: "bg-red-50",
        border: "border-red-200",
        ring: "#ef4444",
      };
  }
}

function priorityClasses(priority: AuditPriority): string {
  switch (priority) {
    case "high":
      return "bg-red-50 text-red-700";
    case "medium":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-blue-50 text-blue-700";
  }
}

function statisticLabel(key: keyof BusinessAudit["statistics"]): string {
  const labels: Record<keyof BusinessAudit["statistics"], string> = {
    active_locations: "Active locations",
    opening_hour_records: "Opening hour records",
    published_offerings: "Published services",
    published_knowledge_entries: "Knowledge entries",
    active_media_assets: "Active media",
  };

  return labels[key];
}

function CheckCard({
  check,
}: {
  check: BusinessAuditCheck;
}) {
  const Icon =
    checkIcons[check.key] ??
    SearchCheck;

  const href =
    actionRoutes[check.key] ??
    "/dashboard";

  return (
    <article
      className={`flex min-w-0 flex-col rounded-xl border p-3.5 transition ${
        check.passed
          ? "border-emerald-200 bg-emerald-50/45"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`grid size-9 shrink-0 place-items-center rounded-lg ${
            check.passed
              ? "bg-emerald-100 text-emerald-600"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          <Icon size={16} />
        </div>

        <span
          className={`rounded-md px-2 py-1 text-[12px] font-semibold ${
            check.passed
              ? "bg-emerald-100 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {check.score}/{check.weight}
        </span>
      </div>

      <div className="mt-3 min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-[14px] font-semibold text-slate-900">
            {check.title}
          </h3>

          {check.passed ? (
            <CheckCircle2
              className="shrink-0 text-emerald-600"
              size={15}
            />
          ) : null}
        </div>

        {typeof check.completed_items ===
          "number" &&
        typeof check.total_items ===
          "number" ? (
          <p className="mt-1 text-[12px] font-medium text-slate-600">
            {check.completed_items} of{" "}
            {check.total_items} completed
          </p>
        ) : typeof check.count ===
          "number" ? (
          <p className="mt-1 text-[12px] font-medium text-slate-600">
            Current total: {check.count}
          </p>
        ) : (
          <p className="mt-1 text-[12px] text-slate-500">
            {check.passed
              ? "Requirement complete"
              : "Needs attention"}
          </p>
        )}

        {!check.passed ? (
          <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-slate-500">
            {check.recommendation}
          </p>
        ) : (
          <p className="mt-2 text-[12px] text-emerald-700">
            Ready for discovery.
          </p>
        )}
      </div>

      {!check.passed ? (
        <Link
          href={href}
          className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-indigo-600"
        >
          Improve
          <ArrowRight size={13} />
        </Link>
      ) : null}
    </article>
  );
}

function ExternalVisibilityPanel({
  view,
  businessId,
}: {
  view: VisibilityView;
  businessId: string;
}) {
  switch (view) {
    case "google-search":
      return (
        <GoogleSearchConsoleCard
          businessId={businessId}
        />
      );

    case "google-visibility":
      return (
        <GoogleVisibilityCard
          businessId={businessId}
        />
      );

    case "ai":
      return (
        <AiVisibilityCard
          businessId={businessId}
        />
      );

    case "external":
      return (
        <BusinessExternalVisibilityCard
          businessId={businessId}
        />
      );

    case "authority":
      return (
        <BusinessAuthorityCard
          businessId={businessId}
        />
      );

    case "growth":
      return (
        <BusinessDiscoverabilityGrowthCard
          businessId={businessId}
        />
      );

    case "activity":
      return (
        <VisibilityActivityCard
          businessId={businessId}
        />
      );

    default:
      return null;
  }
}

export default function VisibilityAuditPage() {
  return <Suspense fallback={<p role="status">Loading visibility workspace…</p>}>
    <VisibilityAuditSelection />
  </Suspense>;
}

function VisibilityAuditSelection() {
  const requested = useSearchParams().get("business");
  const { businesses, selectedBusiness, isLoading, selectBusiness } = useBusinessWorkspace();
  const business = requested === null
    ? selectedBusiness
    : businesses.find((item) => item.public_id === requested) ?? null;
  const requestedBusiness = requested !== null ? business?.public_id : undefined;
  useEffect(() => {
    if (!isLoading && requestedBusiness) selectBusiness(requestedBusiness);
  }, [isLoading, requestedBusiness, selectBusiness]);

  if (isLoading) return <p role="status">Loading businesses…</p>;
  if (requested !== null && !business) return <p role="alert">This business is unavailable.</p>;
  return <VisibilityAudit key={business?.public_id} selectedBusiness={business} />;
}

function VisibilityAudit({ selectedBusiness }: { selectedBusiness: Business | null }) {

  const [audit, setAudit] = useState<BusinessAudit | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [
    activeView,
    setActiveView,
  ] = useState<VisibilityView>(
    "readiness",
  );

  const loadAudit = useCallback(
    async (refresh = false) => {
      if (!selectedBusiness) {
        setAudit(null);
        setLoading(false);
        return;
      }

      try {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const result = await getBusinessAudit(selectedBusiness.public_id);

        setAudit(result);
      } catch (requestError) {
        setError(
          getBusinessAuditError(
            requestError,
            "The visibility audit could not be loaded.",
          ),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedBusiness],
  );

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadAudit();
    }, 0);

    return () => {
      window.clearTimeout(initialLoad);
    };
  }, [loadAudit]);

  const status = useMemo(
    () => (audit ? statusInformation(audit.status) : null),
    [audit],
  );

  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-blue-600"
            size={32}
          />
          <p className="mt-3 text-sm font-semibold text-slate-500">
            Analysing business readiness...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center sm:p-12">
        <SearchCheck className="mx-auto text-slate-300" size={44} />

        <h1 className="mt-4 text-xl font-black text-slate-950">
          No business selected
        </h1>

        <p className="mt-2 text-slate-500">
          Create or select a business before running a visibility audit.
        </p>
      </div>
    );
  }

  if (!audit || !status) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
        <p className="font-black text-red-900">Visibility audit unavailable</p>

        <p className="mt-2 text-sm leading-6 text-red-700">
          {error || "Please try again."}
        </p>

        <button
          type="button"
          onClick={() => void loadAudit()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-black text-white"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  const statisticEntries =
    Object.entries(
      audit.statistics,
    ) as Array<
      [
        keyof BusinessAudit["statistics"],
        number,
      ]
    >;

  const passedChecks =
    audit.checks.filter(
      (check) => check.passed,
    ).length;

  return (
    <div className="mx-auto w-full max-w-[1500px] pb-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
            Visibility & discoverability
          </p>

          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] text-slate-900">
            {audit.business_name}
          </h1>

          <p className="mt-1.5 max-w-3xl text-[14px] leading-5 text-slate-500">
            Review Vizo readiness,
            then inspect Google, AI
            and external visibility
            signals.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() =>
            void loadAudit(true)
          }
          className="inline-flex h-10 w-fit shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-50"
        >
          <RefreshCw
            className={
              refreshing
                ? "animate-spin"
                : ""
            }
            size={15}
          />

          {refreshing
            ? "Refreshing..."
            : "Refresh readiness"}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700">
          {error}
        </div>
      ) : null}

      {/* WORKSPACE NAVIGATION */}
      <nav className="mt-4 flex items-center gap-1 overflow-x-auto rounded-xl border border-[#e2e5ed] bg-white p-1.5">
        {visibilityViews.map(
          (view) => (
            <button
              key={view.id}
              type="button"
              onClick={() =>
                setActiveView(
                  view.id,
                )
              }
              className={`h-9 shrink-0 rounded-lg px-3.5 text-[13px] font-medium transition ${
                activeView ===
                view.id
                  ? "bg-indigo-500 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              {view.label}
            </button>
          ),
        )}
      </nav>

      {activeView ===
      "readiness" ? (
        <>
          {/* COMPACT SCORE SUMMARY */}
          <section
            className={`mt-4 rounded-xl border px-5 py-4 ${status.background} ${status.border}`}
          >
            <div className="grid gap-5 lg:grid-cols-[110px_minmax(0,1fr)_330px] lg:items-center">
              {/* SCORE */}
              <div
                className="relative grid size-[104px] place-items-center rounded-full"
                style={{
                  background:
                    `conic-gradient(${status.ring} ${audit.percentage}%, #e2e8f0 ${audit.percentage}% 100%)`,
                }}
              >
                <div className="grid size-[82px] place-items-center rounded-full bg-white text-center">
                  <div>
                    <p className="text-[27px] font-semibold leading-none text-slate-900">
                      {
                        audit.percentage
                      }
                    </p>

                    <p className="mt-1 text-[12px] font-medium text-slate-500">
                      / 100
                    </p>
                  </div>
                </div>
              </div>

              {/* SUMMARY */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md bg-white px-2.5 py-1 text-[12px] font-semibold ${status.color}`}
                  >
                    Grade{" "}
                    {audit.grade}
                  </span>

                  <span className="text-[12px] text-slate-500">
                    {passedChecks} of{" "}
                    {
                      audit.checks
                        .length
                    }{" "}
                    checks passed
                  </span>
                </div>

                <h2
                  className={`mt-2 text-[20px] font-semibold ${status.color}`}
                >
                  {status.label}
                </h2>

                <p className="mt-1 max-w-2xl text-[13px] leading-5 text-slate-600">
                  {
                    status.description
                  }
                </p>

                <p className="mt-2 text-[12px] text-slate-500">
                  Generated{" "}
                  {formatDate(
                    audit.generated_at,
                  )}
                </p>
              </div>

              {/* QUICK SUMMARY */}
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-white/70 bg-white/75">
                <div className="px-4 py-3 text-center">
                  <p className="text-[22px] font-semibold text-slate-900">
                    {passedChecks}
                  </p>

                  <p className="mt-0.5 text-[12px] text-slate-500">
                    Checks passed
                  </p>
                </div>

                <div className="border-l border-slate-200 px-4 py-3 text-center">
                  <p className="text-[22px] font-semibold text-slate-900">
                    {
                      audit
                        .recommendations
                        .length
                    }
                  </p>

                  <p className="mt-0.5 text-[12px] text-slate-500">
                    Improvements
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ALL 8 CHECKS */}
          <section className="mt-4">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-indigo-500">
                  Readiness checks
                </p>

                <h2 className="mt-1 text-[16px] font-semibold text-slate-900">
                  Vizo readiness
                  requirements
                </h2>
              </div>

              <span className="text-[12px] text-slate-500">
                {
                  audit.checks
                    .length
                }{" "}
                requirements
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {audit.checks.map(
                (check) => (
                  <CheckCard
                    key={
                      check.key
                    }
                    check={check}
                  />
                ),
              )}
            </div>
          </section>

          {/* RECOMMENDATIONS */}
          {audit.recommendations
            .length > 0 ? (
            <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
              <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3">
                <div>
                  <h2 className="text-[14px] font-semibold text-slate-900">
                    Recommended
                    improvements
                  </h2>

                  <p className="mt-0.5 text-[12px] text-slate-500">
                    Actions that can
                    improve readiness.
                  </p>
                </div>

                <CircleAlert
                  size={17}
                  className="text-amber-500"
                />
              </div>

              <div className="grid gap-px bg-[#edf0f5] sm:grid-cols-2 xl:grid-cols-4">
                {audit.recommendations.map(
                  (
                    recommendation,
                    index,
                  ) => (
                    <div
                      key={
                        recommendation.key
                      }
                      className="bg-white p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-slate-100 text-[12px] font-semibold text-slate-600">
                          {index + 1}
                        </span>

                        <span
                          className={`rounded-md px-2 py-1 text-[12px] font-medium capitalize ${priorityClasses(
                            recommendation.priority,
                          )}`}
                        >
                          {
                            recommendation.priority
                          }
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-[13px] font-semibold leading-5 text-slate-800">
                        {
                          recommendation.title
                        }
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-indigo-600">
                          +
                          {
                            recommendation.possible_points
                          }{" "}
                          points
                        </span>

                        <Link
                          href={
                            actionRoutes[
                              recommendation
                                .key
                            ] ??
                            "/dashboard"
                          }
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-700"
                        >
                          Fix
                          <ArrowRight
                            size={12}
                          />
                        </Link>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </section>
          ) : (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <CheckCircle2
                size={17}
                className="shrink-0 text-emerald-600"
              />

              <p className="text-[13px] font-medium text-emerald-700">
                All Vizo readiness
                requirements are
                currently complete.
              </p>
            </div>
          )}

          {/* BUSINESS CONTENT TOTALS */}
          <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
            <div className="grid grid-cols-2 md:grid-cols-5">
              {statisticEntries.map(
                ([key, value], index) => (
                  <div
                    key={key}
                    className={`px-4 py-3 ${
                      index > 0
                        ? "border-l border-[#edf0f5]"
                        : ""
                    }`}
                  >
                    <p className="text-[12px] text-slate-500">
                      {statisticLabel(
                        key,
                      )}
                    </p>

                    <p className="mt-1 text-[18px] font-semibold text-slate-900">
                      {value}
                    </p>
                  </div>
                ),
              )}
            </div>
          </section>
        </>
      ) : (
        /* ONLY ONE EXTERNAL MODULE AT A TIME */
        <section className="mt-4">
          <ExternalVisibilityPanel
            view={activeView}
            businessId={
              selectedBusiness.public_id
            }
          />
        </section>
      )}
    </div>
  );
}
