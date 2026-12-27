"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CalendarClock,
  CircleAlert,
  Eye,
  Gauge,
  History,
  LoaderCircle,
  MousePointerClick,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

import {
  getVisibilityGrowth,
  getVisibilityGrowthError,
} from "@/services/visibility-growth.service";
import type {
  VisibilityGrowthCycle,
  VisibilityGrowthData,
  VisibilityMetricChange,
} from "@/types/visibility-growth";

interface VisibilityGrowthCardProps {
  businessId: string;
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

function formatShortDate(value: string | null): string {
  if (!value) {
    return "Unknown";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatValue(value: number | null, suffix = ""): string {
  if (value === null) {
    return "N/A";
  }

  return `${formatNumber(value)}${suffix}`;
}

function formatRatio(visible: number | null, measured: number | null): string {
  if (visible === null || measured === null) {
    return "N/A";
  }

  return `${formatNumber(visible)} / ${formatNumber(measured)}`;
}

function triggerLabel(trigger: string): string {
  switch (trigger) {
    case "baseline":
      return "Baseline";

    case "scheduled":
      return "Scheduled";

    case "manual":
      return "Manual";

    default:
      return trigger.replaceAll("_", " ");
  }
}

function cycleStatusClasses(status: string): string {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700";

    case "partial":
      return "bg-amber-50 text-amber-700";

    case "failed":
      return "bg-red-50 text-red-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function trendInformation(data: VisibilityGrowthData) {
  switch (data.trend) {
    case "improving":
      return {
        label: "Improving",
        description:
          "The latest production visibility cycle improved more signals than it declined.",
        classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };

    case "declining":
      return {
        label: "Needs attention",
        description:
          "The latest production visibility cycle declined across more signals than it improved.",
        classes: "border-red-200 bg-red-50 text-red-700",
      };

    case "stable":
      return {
        label: "Stable",
        description:
          "The latest production visibility measurements are mostly unchanged from the previous production cycle.",
        classes: "border-blue-200 bg-blue-50 text-blue-700",
      };

    default:
      if (data.has_history) {
        return {
          label: "Baseline established",
          description:
            "Vizo has a production baseline. A later successful scheduled cycle is needed before growth can be measured.",
          classes: "border-violet-200 bg-violet-50 text-violet-700",
        };
      }

      return {
        label: "Waiting for baseline",
        description:
          "Visibility measurements may exist, but Vizo does not yet have a production baseline for long-term comparison.",
        classes: "border-slate-200 bg-slate-50 text-slate-700",
      };
  }
}

export function VisibilityGrowthCard({
  businessId,
}: VisibilityGrowthCardProps) {
  const [data, setData] = useState<VisibilityGrowthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    async (manual = false) => {
      try {
        if (manual) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const result = await getVisibilityGrowth(businessId);

        setData(result);
      } catch (requestError) {
        setError(
          getVisibilityGrowthError(
            requestError,
            "Unable to load visibility growth history.",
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

  const trend = useMemo(
    () =>
      data
        ? trendInformation(data)
        : {
            label: "Visibility growth",
            description: "",
            classes: "border-slate-200 bg-slate-50 text-slate-700",
          },
    [data],
  );

  const chartData = useMemo(
    () =>
      (data?.history ?? []).map((cycle, index) => ({
        cycle: index + 1,
        label: formatShortDate(cycle.measured_at),
        externalProminence: cycle.metrics.external_prominence,
        searchIntent: cycle.metrics.search_intent_relevance,
        googleCoverage: cycle.metrics.google_page_coverage_percent,
      })),
    [data?.history],
  );

  const recentCycles = useMemo(
    () => [...(data?.recent_cycles ?? [])].reverse().slice(0, 5),
    [data?.recent_cycles],
  );

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Loading visibility growth...
        </div>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex gap-3 rounded-2xl bg-red-50 p-4 text-red-700">
          <CircleAlert className="mt-0.5 shrink-0" size={20} />

          <div>
            <p className="font-black">Visibility growth unavailable</p>

            <p className="mt-1 text-sm leading-6">
              {error || "Visibility growth information could not be loaded."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const currentCycle = data.current ?? data.latest;

  if (!currentCycle) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex gap-3 rounded-2xl bg-slate-50 p-4 text-slate-700">
          <History className="mt-0.5 shrink-0" size={20} />

          <div>
            <p className="font-black">No reliable visibility measurement yet</p>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Vizo needs one successfully completed visibility cycle before it
              can show the current visibility state.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const current = currentCycle.metrics;
  const changes = data.has_comparison ? (data.changes?.metrics ?? {}) : {};

  const warnings = Object.values(currentCycle.warnings ?? {});

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <TrendingUp size={21} className="text-blue-600" />

            <h2 className="text-lg font-black text-slate-950">
              Visibility growth over time
            </h2>
          </div>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Track real visibility changes over time without allowing manual
            refreshes or failed provider checks to create false growth signals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load(true)}
          disabled={refreshing}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />

          {refreshing ? "Refreshing..." : "Reload history"}
        </button>
      </div>

      <div className={`mt-5 rounded-2xl border p-4 ${trend.classes}`}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-black">{trend.label}</p>

            <p className="mt-1 max-w-3xl text-sm leading-6 opacity-90">
              {trend.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-black">
            <span className="rounded-full bg-white/70 px-3 py-1.5">
              {data.historical_cycle_count} production cycle
              {data.historical_cycle_count === 1 ? "" : "s"}
            </span>

            <span className="rounded-full bg-white/70 px-3 py-1.5">
              {data.cycle_count} saved run
              {data.cycle_count === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Current measurement"
          value={formatDate(currentCycle.measured_at)}
        />

        <SummaryCard
          label="Measurement type"
          value={triggerLabel(currentCycle.trigger)}
        />

        <SummaryCard
          label="Production history"
          value={`${data.historical_cycle_count} cycle${
            data.historical_cycle_count === 1 ? "" : "s"
          }`}
        />

        <SummaryCard
          label="Comparison"
          value={data.has_comparison ? "Available" : "Not available yet"}
        />
      </div>

      <div className="mt-7">
        <SectionHeading
          title="Current Google visibility"
          description="Latest reliable Google visibility measurement. This is current state, not automatically a historical growth comparison."
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <GrowthMetric
            icon={Eye}
            label="Business page impressions"
            value={formatValue(current.google_impressions)}
            change={changes.google_impressions}
          />

          <GrowthMetric
            icon={TrendingUp}
            label="All Vizo impressions"
            value={formatValue(current.google_total_impressions)}
            change={changes.google_total_impressions}
          />

          <GrowthMetric
            icon={MousePointerClick}
            label="Google clicks"
            value={formatValue(current.google_total_clicks)}
            change={changes.google_total_clicks}
          />

          <GrowthMetric
            icon={Search}
            label="Pages getting impressions"
            value={formatRatio(
              current.google_pages_with_impressions,
              current.google_pages_measured,
            )}
            change={changes.google_pages_with_impressions}
          />

          <GrowthMetric
            icon={Gauge}
            label="Page coverage"
            value={formatValue(current.google_page_coverage_percent, "%")}
            change={changes.google_page_coverage_percent}
            changeSuffix="%"
          />
        </div>
      </div>

      <div className="mt-7">
        <SectionHeading
          title="Current AI visibility"
          description="Latest reliable AI checks. Provider failures or quota limits are shown as unavailable rather than interpreted as visibility decline."
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <GrowthMetric
            icon={Sparkles}
            label="Gemini Native"
            value={formatValue(current.gemini_native_score, "/100")}
            change={changes.gemini_native_score}
          />

          <GrowthMetric
            icon={Search}
            label="Gemini Search"
            value={formatValue(current.gemini_search_score, "/100")}
            change={changes.gemini_search_score}
          />

          <GrowthMetric
            icon={Bot}
            label="OpenAI Search"
            value={formatValue(current.openai_score, "/100")}
            change={changes.openai_score}
          />

          <GrowthMetric
            icon={Search}
            label="Tavily Search"
            value={formatValue(current.tavily_score, "/100")}
            change={changes.tavily_score}
          />
        </div>

        {warnings.length > 0 && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex gap-3">
              <CircleAlert
                className="mt-0.5 shrink-0 text-amber-700"
                size={19}
              />

              <div>
                <p className="text-sm font-black text-amber-900">
                  Provider notice
                </p>

                <div className="mt-1 space-y-1">
                  {warnings.map((warning, index) => (
                    <p
                      key={`${warning}-${index}`}
                      className="text-sm leading-6 text-amber-800"
                    >
                      {warning}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-7">
        <SectionHeading
          title="Current discoverability"
          description="External authority and query evidence currently measured by Vizo."
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <GrowthMetric
            icon={Gauge}
            label="External prominence"
            value={formatValue(current.external_prominence, "/100")}
            change={changes.external_prominence}
          />

          <GrowthMetric
            icon={Target}
            label="Visible queries"
            value={formatValue(current.visible_queries)}
            change={changes.visible_queries}
          />

          <GrowthMetric
            icon={Bot}
            label="AI-mentioned queries"
            value={formatValue(current.ai_mentioned_queries)}
            change={changes.ai_mentioned_queries}
          />

          <GrowthMetric
            icon={CircleAlert}
            label="Visibility gaps"
            value={formatValue(current.visibility_gaps)}
            change={changes.visibility_gaps}
          />

          <GrowthMetric
            icon={TrendingUp}
            label="Growth actions"
            value={formatValue(current.growth_actions)}
            change={changes.growth_actions}
          />
        </div>
      </div>

      <div className="mt-7">
        <SectionHeading
          title="Production growth history"
          description="Only completed baseline and scheduled cycles are used here. Manual refreshes do not determine the long-term trend."
        />

        {chartData.length >= 2 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 p-3 sm:p-5">
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -20,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />

                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                  />

                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                  />

                  <Legend
                    wrapperStyle={{
                      fontSize: 12,
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="externalProminence"
                    name="External prominence"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    connectNulls={false}
                  />

                  <Line
                    type="monotone"
                    dataKey="searchIntent"
                    name="Search intent"
                    stroke="#7c3aed"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    connectNulls={false}
                  />

                  <Line
                    type="monotone"
                    dataKey="googleCoverage"
                    name="Google page coverage"
                    stroke="#059669"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-400">
              Charted signals use a 0–100 scale so different measurements are
              not mixed with raw impression or click counts.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-violet-200 bg-violet-50 p-5">
            <div className="flex gap-3">
              <CalendarClock
                className="mt-0.5 shrink-0 text-violet-600"
                size={20}
              />

              <div>
                <p className="font-black text-violet-900">
                  Production baseline ready
                </p>

                <p className="mt-1 text-sm leading-6 text-violet-700">
                  Vizo needs one later successful scheduled cycle before it can
                  draw a real growth trend.
                </p>

                {data.latest && (
                  <p className="mt-2 text-xs font-bold text-violet-600">
                    Baseline measured {formatDate(data.latest.measured_at)}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {data.changes && data.has_comparison && (
        <div className="mt-7">
          <SectionHeading
            title="Latest production comparison"
            description="Changes between the latest two production visibility cycles."
          />

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryMetric
              label="Improved"
              value={data.changes.summary.improved}
            />

            <SummaryMetric
              label="Declined"
              value={data.changes.summary.declined}
            />

            <SummaryMetric
              label="Unchanged"
              value={data.changes.summary.unchanged}
            />

            <SummaryMetric
              label="New measurements"
              value={data.changes.summary.new_measurements}
            />
          </div>
        </div>
      )}

      {recentCycles.length > 0 && (
        <div className="mt-7">
          <SectionHeading
            title="Recent measurements"
            description="Operational runs are shown for transparency. Manual and partial runs do not control the production trend."
          />

          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
            {recentCycles.map((cycle, index) => (
              <RecentCycleRow
                key={cycle.cycle_id}
                cycle={cycle}
                last={index === recentCycles.length - 1}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 rounded-2xl bg-slate-50 p-4">
        <p className="text-sm font-black text-slate-900">
          How Vizo measures growth
        </p>

        <p className="mt-2 text-sm leading-6 text-slate-600">{data.note}</p>

        <p className="mt-2 text-xs leading-5 text-slate-400">
          Comparison basis: completed baseline and scheduled visibility cycles.
          Manual refreshes remain visible but do not manufacture historical
          growth.
        </p>
      </div>
    </section>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h3 className="font-black text-slate-950">{title}</h3>

      <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

function GrowthMetric({
  icon: Icon,
  label,
  value,
  change,
  changeSuffix = "",
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  change?: VisibilityMetricChange;
  changeSuffix?: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon size={16} />

        <p className="text-xs font-black uppercase tracking-wider">{label}</p>
      </div>

      <p className="mt-3 break-words text-2xl font-black text-slate-950">
        {value}
      </p>

      {change && <MetricChange change={change} suffix={changeSuffix} />}
    </div>
  );
}

function MetricChange({
  change,
  suffix = "",
}: {
  change: VisibilityMetricChange;
  suffix?: string;
}) {
  if (change.status === "new_measurement") {
    return (
      <p className="mt-2 text-xs font-black text-blue-600">New measurement</p>
    );
  }

  if (change.status === "unavailable" || change.change === null) {
    return null;
  }

  if (change.status === "unchanged") {
    return <p className="mt-2 text-xs font-black text-slate-400">No change</p>;
  }

  const improved = change.status === "improved";
  const movedUp = change.change > 0;

  const Icon = movedUp ? ArrowUpRight : ArrowDownRight;

  const previous =
    change.previous === null
      ? "N/A"
      : `${formatNumber(change.previous)}${suffix}`;

  const latest =
    change.latest === null ? "N/A" : `${formatNumber(change.latest)}${suffix}`;

  const difference =
    `${change.change > 0 ? "+" : ""}` +
    `${formatNumber(change.change)}${suffix}`;

  return (
    <div
      className={`mt-2 flex flex-wrap items-center gap-1 text-xs font-black ${
        improved ? "text-emerald-600" : "text-red-600"
      }`}
    >
      <Icon size={14} />

      <span>{difference}</span>

      <span className="font-semibold opacity-70">
        ({previous} → {latest})
      </span>
    </div>
  );
}

function SummaryMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-xs font-black uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-xl font-black text-slate-950">{value}</p>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-xs font-black uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-black text-slate-900">
        {value}
      </p>
    </div>
  );
}

function RecentCycleRow({
  cycle,
  last,
}: {
  cycle: VisibilityGrowthCycle;
  last: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
        last ? "" : "border-b border-slate-100"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-black text-slate-900">
            {triggerLabel(cycle.trigger)}
          </p>

          <span
            className={`rounded-full px-2.5 py-1 text-[0.68rem] font-black uppercase tracking-wide ${cycleStatusClasses(
              cycle.status,
            )}`}
          >
            {cycle.status}
          </span>
        </div>

        <p className="mt-1 text-xs font-semibold text-slate-400">
          {formatDate(cycle.measured_at)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-500">
        <span className="rounded-full bg-slate-100 px-3 py-1.5">
          Prominence {formatValue(cycle.metrics.external_prominence, "/100")}
        </span>

        <span className="rounded-full bg-slate-100 px-3 py-1.5">
          Google {formatValue(cycle.metrics.google_total_impressions)}{" "}
          impressions
        </span>

        <span className="rounded-full bg-slate-100 px-3 py-1.5">
          AI mentions {formatValue(cycle.metrics.ai_mentioned_queries)}
        </span>

        {cycle.error_keys.length > 0 && (
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-700">
            {cycle.error_keys.length} issue
            {cycle.error_keys.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </div>
  );
}
