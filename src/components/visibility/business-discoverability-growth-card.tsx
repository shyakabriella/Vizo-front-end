"use client";

import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Circle,
  CircleAlert,
  Globe2,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  getBusinessAuthorityError,
  getBusinessDiscoverabilityGrowth,
} from "@/services/business-authority.service";
import type {
  BusinessDiscoverabilityGrowth,
  DiscoverabilityGrowthAction,
  DiscoverabilityPlatform,
  DiscoverabilityPriority,
} from "@/types/business-authority";

interface BusinessDiscoverabilityGrowthCardProps {
  businessId: string;
}

function statusLabel(status: string) {
  switch (status) {
    case "strong":
      return "Strong";

    case "good":
      return "Good";

    case "developing":
      return "Developing";

    case "early":
      return "Early";

    case "weak":
      return "Needs growth";

    case "needs_work":
      return "Needs work";

    default:
      return status.replaceAll("_", " ");
  }
}

function priorityLabel(priority: DiscoverabilityPriority) {
  switch (priority) {
    case "critical":
      return "Critical";

    case "high":
      return "High";

    case "medium":
      return "Medium";

    default:
      return "Low";
  }
}

function priorityClasses(priority: DiscoverabilityPriority) {
  switch (priority) {
    case "critical":
      return "border-red-200 bg-red-50 text-red-700";

    case "high":
      return "border-orange-200 bg-orange-50 text-orange-700";

    case "medium":
      return "border-amber-200 bg-amber-50 text-amber-700";

    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

function actionIcon(priority: DiscoverabilityPriority) {
  if (priority === "critical") {
    return AlertTriangle;
  }

  if (priority === "high") {
    return CircleAlert;
  }

  return Target;
}

function actionDescription(action: DiscoverabilityGrowthAction) {
  return (
    action.description ??
    action.action ??
    "Complete this action to strengthen the business's discoverability signals."
  );
}

function ScorePanel({
  title,
  score,
  maxScore,
  grade,
  status,
}: {
  title: string;
  score: number;
  maxScore: number;
  grade: string;
  status: string;
}) {
  const percentage =
    maxScore > 0 ? Math.min(100, Math.round((score / maxScore) * 100)) : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{title}</p>

          <div className="mt-2 flex items-end gap-2">
            <span className="text-4xl font-black tracking-tight text-slate-950">
              {score}
            </span>

            <span className="pb-1 text-sm font-bold text-slate-400">
              / {maxScore}
            </span>
          </div>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">
          Grade {grade}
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

      <p className="mt-3 text-sm font-black text-slate-700">
        {statusLabel(status)}
      </p>
    </div>
  );
}

function PlatformCard({ platform }: { platform: DiscoverabilityPlatform }) {
  const present = platform.present;

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${
            present
              ? "bg-emerald-50 text-emerald-600"
              : "bg-slate-100 text-slate-400"
          }`}
        >
          {present ? <CheckCircle2 size={19} /> : <Circle size={19} />}
        </div>

        <div className="min-w-0">
          <p className="truncate font-black text-slate-900">{platform.label}</p>

          <p className="mt-0.5 text-xs font-semibold text-slate-400">
            {platform.verified
              ? "Verified"
              : present
                ? "Present"
                : "Not connected"}
          </p>
        </div>
      </div>

      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-black ${
          present
            ? "bg-emerald-50 text-emerald-700"
            : "bg-slate-100 text-slate-600"
        }`}
      >
        {present ? "Found" : "Missing"}
      </span>
    </div>
  );
}

export function BusinessDiscoverabilityGrowthCard({
  businessId,
}: BusinessDiscoverabilityGrowthCardProps) {
  const [growth, setGrowth] = useState<BusinessDiscoverabilityGrowth | null>(
    null,
  );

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

        const result = await getBusinessDiscoverabilityGrowth(businessId);

        setGrowth(result);
      } catch (requestError) {
        setError(
          getBusinessAuthorityError(
            requestError,
            "Unable to load the discoverability growth plan.",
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

  const platforms = useMemo(
    () => (growth ? Object.entries(growth.platform_presence) : []),
    [growth],
  );

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Building discoverability growth plan...
        </div>
      </section>
    );
  }

  if (!growth) {
    return (
      <section className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-6">
        <p className="font-black text-red-900">Growth plan unavailable</p>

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

  const actions = growth.growth_plan.actions ?? [];

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600">
              <Sparkles size={22} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-950">
                  Grow Discoverability
                </h2>

                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-black text-blue-700">
                  Growth Engine
                </span>
              </div>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                Prioritized actions that can strengthen how customers, search
                engines and AI systems discover and understand this business.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void load(true)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-blue-300 hover:text-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} size={16} />

            {refreshing ? "Refreshing..." : "Refresh plan"}
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="p-5 sm:p-7">
        <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
          <div className="flex gap-3">
            <MapPin className="mt-0.5 shrink-0 text-blue-600" size={20} />

            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">
                Recommended public identity
              </p>

              <p className="mt-2 text-lg font-black text-slate-950">
                {growth.identity.recommended_public_identity}
              </p>

              {growth.identity.website && (
                <p className="mt-1 break-all text-sm font-semibold text-slate-500">
                  {growth.identity.website}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <ScorePanel
            title="Vizo readiness"
            score={growth.readiness.score}
            maxScore={growth.readiness.max_score}
            grade={growth.readiness.grade}
            status={growth.readiness.status}
          />

          <ScorePanel
            title="External authority"
            score={growth.external_authority.score}
            maxScore={growth.external_authority.max_score}
            grade={growth.external_authority.grade}
            status={growth.external_authority.status}
          />
        </div>

        <div className="mt-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.16em] text-blue-600">
                Platform presence
              </p>

              <h3 className="mt-2 text-lg font-black text-slate-950">
                Where the business is represented
              </h3>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-black">
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">
                {platforms.filter(([, platform]) => platform.present).length}{" "}
                present
              </span>

              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                {platforms.filter(([, platform]) => !platform.present).length}{" "}
                missing
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {platforms.map(([key, platform]) => (
              <PlatformCard key={key} platform={platform} />
            ))}
          </div>
        </div>

        <div className="mt-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.16em] text-blue-600">
                Priority actions
              </p>

              <h3 className="mt-2 text-lg font-black text-slate-950">
                What to improve next
              </h3>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Work from the highest-priority actions downward.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {growth.growth_plan.critical_actions > 0 && (
                <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-black text-red-700">
                  {growth.growth_plan.critical_actions} critical
                </span>
              )}

              {growth.growth_plan.high_priority_actions > 0 && (
                <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-black text-orange-700">
                  {growth.growth_plan.high_priority_actions} high priority
                </span>
              )}

              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600">
                {growth.growth_plan.total_actions} total
              </span>
            </div>
          </div>

          {actions.length > 0 ? (
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {actions.map((action, index) => {
                const Icon = actionIcon(action.priority);

                return (
                  <div
                    key={action.key ?? `${action.title}-${index}`}
                    className="rounded-2xl border border-slate-200 p-4 sm:p-5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`grid size-10 shrink-0 place-items-center rounded-xl border ${priorityClasses(
                          action.priority,
                        )}`}
                      >
                        <Icon size={18} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-black text-slate-950">
                            {action.title}
                          </p>

                          <span
                            className={`rounded-full border px-2 py-0.5 text-[0.68rem] font-black uppercase tracking-wide ${priorityClasses(
                              action.priority,
                            )}`}
                          >
                            {priorityLabel(action.priority)}
                          </span>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          {actionDescription(action)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <BadgeCheck className="text-emerald-600" size={22} />

              <div>
                <p className="font-black text-emerald-900">
                  No priority actions
                </p>

                <p className="mt-1 text-sm text-emerald-700">
                  The Growth Engine has no current improvement actions for this
                  business.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {growth.external_authority.total_citations}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Citations recorded
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {growth.external_authority.verified_citations}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Verified citations
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {growth.external_authority.source_categories}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Source categories
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-2xl font-black text-slate-950">
              {growth.external_authority.average_nap_score === null
                ? "—"
                : `${growth.external_authority.average_nap_score}%`}
            </p>

            <p className="mt-1 text-xs font-bold text-slate-500">
              Average NAP consistency
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex gap-3">
            <Globe2 className="mt-0.5 shrink-0 text-slate-500" size={18} />

            <p className="text-sm leading-6 text-slate-600">{growth.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
