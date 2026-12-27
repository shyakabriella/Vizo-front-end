"use client";

import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  Eye,
  Globe2,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Scissors,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  getBusinessAnalytics,
  getBusinessAnalyticsError,
} from "@/services/analytics.service";
import type {
  BusinessAnalytics,
  BusinessAnalyticsDaily,
  BusinessAnalyticsRecentEvent,
  BusinessAnalyticsSuggestion,
} from "@/types/business-analytics";

const periods = [
  { label: "7 days", value: 7 },
  { label: "30 days", value: 30 },
  { label: "90 days", value: 90 },
  { label: "1 year", value: 365 },
];

function number(value: number): string {
  return new Intl.NumberFormat("en").format(value);
}

function formatDate(
  value?: string | null,
): string {
  if (!value) {
    return "Unknown";
  }

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "en",
    {
      dateStyle: "medium",
      timeStyle: "short",
    },
  ).format(date);
}

function eventLabel(
  eventType: string,
): string {
  return eventType
    .split("_")
    .map(
      (part) =>
        part.charAt(0).toUpperCase() +
        part.slice(1),
    )
    .join(" ");
}

function metadataTitle(
  metadata?:
    | Record<string, unknown>
    | null,
): string | null {
  const value =
    metadata?.page_title;

  return typeof value ===
    "string" &&
    value.trim()
    ? value
    : null;
}

function compactChartData(
  values: BusinessAnalyticsDaily[],
  maximumPoints = 30,
): BusinessAnalyticsDaily[] {
  if (
    values.length <=
    maximumPoints
  ) {
    return values;
  }

  const groupSize =
    Math.ceil(
      values.length /
        maximumPoints,
    );

  const grouped:
    BusinessAnalyticsDaily[] = [];

  for (
    let index = 0;
    index < values.length;
    index += groupSize
  ) {
    const group =
      values.slice(
        index,
        index + groupSize,
      );

    grouped.push({
      date: group[0].date,
      events: group.reduce(
        (total, item) =>
          total + item.events,
        0,
      ),
    });
  }

  return grouped;
}

function suggestionActionHref(
  actionKey?: string,
): string {
  switch (actionKey) {
    case "promote_services":
    case "review_services":
      return "/dashboard/services";

    case "review_location":
      return "/dashboard/locations";

    case "review_contact":
    case "review_profile":
      return "/dashboard/business-profile";

    default:
      return "/dashboard";
  }
}

function InsightRow({
  suggestion,
}: {
  suggestion:
    BusinessAnalyticsSuggestion;
}) {
  return (
    <div className="grid gap-3 px-5 py-4 lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,1fr)_140px] lg:items-start">
      <div>
        <h3 className="text-[14px] font-semibold leading-5 text-slate-900">
          {suggestion.title}
        </h3>

        <p
          className={`mt-1 text-[12px] font-medium capitalize ${
            suggestion.priority ===
            "high"
              ? "text-red-600"
              : suggestion.priority ===
                  "medium"
                ? "text-amber-600"
                : "text-slate-500"
          }`}
        >
          {suggestion.priority}{" "}
          priority
        </p>
      </div>

      <div>
        <p className="text-[12px] font-medium text-slate-400">
          Observation
        </p>

        <p className="mt-1 text-[13px] leading-5 text-slate-600">
          {suggestion.message}
        </p>
      </div>

      <div>
        <p className="text-[12px] font-medium text-slate-400">
          Recommendation
        </p>

        <p className="mt-1 text-[13px] leading-5 text-slate-700">
          {
            suggestion.recommendation
          }
        </p>
      </div>

      <div className="lg:text-right">
        {suggestion.action ? (
          <Link
            href={suggestionActionHref(
              suggestion.action.key,
            )}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            {
              suggestion.action
                .label
            }

            <ArrowRight size={13} />
          </Link>
        ) : (
          <span className="text-[12px] text-slate-400">
            No action
          </span>
        )}
      </div>
    </div>
  );
}

function RecentEventRow({
  event,
}: {
  event:
    BusinessAnalyticsRecentEvent;
}) {
  const title =
    metadataTitle(
      event.metadata,
    ) ??
    event.page_host ??
    "Website event";

  return (
    <div className="grid gap-1 border-b border-[#edf0f5] py-3 last:border-b-0">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <p className="truncate text-[13px] font-medium text-slate-800">
          {title}
        </p>

        <span className="shrink-0 text-[12px] font-medium text-slate-500">
          {eventLabel(
            event.event_type,
          )}
        </span>
      </div>

      {event.page_url ? (
        <p
          title={event.page_url}
          className="truncate text-[12px] text-slate-400"
        >
          {event.page_url}
        </p>
      ) : null}

      <p className="text-[11px] text-slate-400">
        {formatDate(
          event.occurred_at,
        )}
      </p>
    </div>
  );
}

export default function AnalyticsPage() {
  const {
    selectedBusiness,
    isLoading:
      businessLoading,
  } =
    useBusinessWorkspace();

  const [
    analytics,
    setAnalytics,
  ] =
    useState<
      BusinessAnalytics | null
    >(null);

  const [days, setDays] =
    useState(30);

  const [loading, setLoading] =
    useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const loadAnalytics =
    useCallback(
      async (
        refresh = false,
      ) => {
        if (!selectedBusiness) {
          setAnalytics(null);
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

          const result =
            await getBusinessAnalytics(
              selectedBusiness.public_id,
              days,
            );

          setAnalytics(result);
        } catch (
          requestError
        ) {
          setError(
            getBusinessAnalyticsError(
              requestError,
              "Business analytics could not be loaded.",
            ),
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [
        days,
        selectedBusiness,
      ],
    );

  useEffect(() => {
    const initialLoad =
      window.setTimeout(
        () => {
          void loadAnalytics();
        },
        0,
      );

    return () => {
      window.clearTimeout(
        initialLoad,
      );
    };
  }, [loadAnalytics]);

  const chartData =
    useMemo(
      () =>
        compactChartData(
          analytics?.daily ??
            [],
        ),
      [analytics],
    );

  const maximumEvents =
    useMemo(
      () =>
        Math.max(
          1,
          ...chartData.map(
            (item) =>
              item.events,
          ),
        ),
      [chartData],
    );

  if (
    businessLoading ||
    loading
  ) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-indigo-500"
            size={28}
          />

          <p className="mt-3 text-[13px] text-slate-500">
            Loading analytics...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl border border-slate-200 bg-white p-8 text-center">
        <BarChart3
          className="mx-auto text-slate-300"
          size={34}
        />

        <h1 className="mt-3 text-[18px] font-semibold text-slate-900">
          No business selected
        </h1>

        <p className="mt-1 text-[13px] text-slate-500">
          Select a business
          before viewing
          analytics.
        </p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="border border-red-200 bg-red-50 p-6">
        <p className="text-[14px] font-semibold text-red-800">
          Analytics unavailable
        </p>

        <p className="mt-1 text-[13px] text-red-700">
          {error ||
            "Please try again."}
        </p>

        <button
          type="button"
          onClick={() =>
            void loadAnalytics()
          }
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-red-700 px-4 text-[13px] font-semibold text-white"
        >
          <RefreshCw
            size={14}
          />
          Try again
        </button>
      </div>
    );
  }

  const customerActions =
    analytics.summary
      .booking_clicks +
    analytics.summary
      .whatsapp_clicks +
    analytics.summary
      .phone_clicks +
    analytics.summary
      .directions_clicks;

  return (
    <div className="mx-auto w-full max-w-[1500px] pb-8">
      {/* HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.15em] text-indigo-500">
            Analytics
          </p>

          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] text-slate-900">
            {
              selectedBusiness.name
            }
          </h1>

          <p className="mt-1.5 text-[14px] text-slate-500">
            Website activity and
            customer engagement.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={days}
            disabled={refreshing}
            onChange={(event) =>
              setDays(
                Number(
                  event.target
                    .value,
                ),
              )
            }
            className="h-10 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[13px] text-slate-700 outline-none"
          >
            {periods.map(
              (period) => (
                <option
                  key={
                    period.value
                  }
                  value={
                    period.value
                  }
                >
                  {
                    period.label
                  }
                </option>
              ),
            )}
          </select>

          <button
            type="button"
            disabled={refreshing}
            onClick={() =>
              void loadAnalytics(
                true,
              )
            }
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[13px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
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
              : "Refresh"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      ) : null}

      {/* ONE REPORT WORKSPACE */}
      <section className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        {/* SUMMARY */}
        <div className="grid grid-cols-2 border-b border-[#e8ebf1] lg:grid-cols-4">
          {[
            {
              label:
                "Page views",
              value:
                analytics.summary
                  .page_views,
            },
            {
              label:
                "Unique sessions",
              value:
                analytics.summary
                  .unique_sessions,
            },
            {
              label:
                "Service views",
              value:
                analytics.summary
                  .service_views,
            },
            {
              label:
                "Customer actions",
              value:
                customerActions,
            },
          ].map(
            (
              metric,
              index,
            ) => (
              <div
                key={
                  metric.label
                }
                className={`px-5 py-4 ${
                  index > 0
                    ? "border-l border-[#e8ebf1]"
                    : ""
                }`}
              >
                <p className="text-[13px] text-slate-500">
                  {
                    metric.label
                  }
                </p>

                <p className="mt-1 text-[25px] font-semibold tracking-[-0.02em] text-slate-900">
                  {number(
                    metric.value,
                  )}
                </p>
              </div>
            ),
          )}
        </div>

        {/* ACTIVITY */}
        <div className="grid border-b border-[#e8ebf1] xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="border-b border-[#e8ebf1] px-5 py-4 xl:border-b-0 xl:border-r">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-slate-900">
                  Website activity
                </h2>

                <p className="mt-1 text-[13px] text-slate-500">
                  Events recorded
                  during this period.
                </p>
              </div>

              <span className="text-[12px] text-slate-400">
                {
                  analytics.period
                    .days
                }{" "}
                days
              </span>
            </div>

            <div className="mt-5 flex h-[170px] items-end gap-1.5">
              {chartData.map(
                (item) => {
                  const height =
                    Math.max(
                      4,
                      Math.round(
                        (item.events /
                          maximumEvents) *
                          100,
                      ),
                    );

                  return (
                    <div
                      key={
                        item.date
                      }
                      title={`${item.date}: ${number(item.events)} events`}
                      className="flex min-w-0 flex-1 items-end"
                    >
                      <div
                        className="w-full bg-indigo-400"
                        style={{
                          height: `${height}%`,
                        }}
                      />
                    </div>
                  );
                },
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 border-t border-[#edf0f5] pt-3">
              <div>
                <p className="text-[12px] text-slate-400">
                  Total events
                </p>

                <p className="mt-0.5 text-[15px] font-semibold text-slate-800">
                  {number(
                    analytics
                      .summary
                      .total_events,
                  )}
                </p>
              </div>

              <div className="text-center">
                <p className="text-[12px] text-slate-400">
                  Script loads
                </p>

                <p className="mt-0.5 text-[15px] font-semibold text-slate-800">
                  {number(
                    analytics
                      .summary
                      .script_loads,
                  )}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[12px] text-slate-400">
                  Unique pages
                </p>

                <p className="mt-0.5 text-[15px] font-semibold text-slate-800">
                  {number(
                    analytics
                      .summary
                      .unique_pages,
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          <div>
            <div className="border-b border-[#edf0f5] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-slate-900">
                Customer actions
              </h2>

              <p className="mt-1 text-[13px] text-slate-500">
                Higher-intent
                visitor activity.
              </p>
            </div>

            {[
              {
                label:
                  "Booking clicks",
                value:
                  analytics.summary
                    .booking_clicks,
                icon:
                  CalendarCheck2,
              },
              {
                label:
                  "WhatsApp",
                value:
                  analytics.summary
                    .whatsapp_clicks,
                icon:
                  MessageCircle,
              },
              {
                label:
                  "Phone",
                value:
                  analytics.summary
                    .phone_clicks,
                icon: Phone,
              },
              {
                label:
                  "Directions",
                value:
                  analytics.summary
                    .directions_clicks,
                icon: MapPin,
              },
            ].map(
              (item) => {
                const Icon =
                  item.icon;

                return (
                  <div
                    key={
                      item.label
                    }
                    className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3 last:border-b-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon
                        size={15}
                        className="text-slate-400"
                      />

                      <span className="text-[13px] text-slate-700">
                        {
                          item.label
                        }
                      </span>
                    </div>

                    <span className="text-[16px] font-semibold text-slate-900">
                      {number(
                        item.value,
                      )}
                    </span>
                  </div>
                );
              },
            )}
          </div>
        </div>

        {/* INSIGHTS */}
        {analytics.suggestions
          ?.length > 0 ? (
          <div className="border-b border-[#e8ebf1]">
            <div className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
              <div>
                <h2 className="text-[16px] font-semibold text-slate-900">
                  Business insights
                </h2>

                <p className="mt-1 text-[13px] text-slate-500">
                  Observations and
                  recommended actions
                  from your current
                  activity.
                </p>
              </div>

              <span className="text-[12px] text-slate-400">
                {
                  analytics
                    .suggestions
                    .length
                }{" "}
                insights
              </span>
            </div>

            <div className="divide-y divide-[#edf0f5]">
              {analytics.suggestions.map(
                (suggestion) => (
                  <InsightRow
                    key={
                      suggestion.key
                    }
                    suggestion={
                      suggestion
                    }
                  />
                ),
              )}
            </div>
          </div>
        ) : null}

        {/* ATTRIBUTION */}
        <div className="grid border-b border-[#e8ebf1] xl:grid-cols-2">
          {/* TRAFFIC */}
          <div className="border-b border-[#e8ebf1] px-5 py-4 xl:border-b-0 xl:border-r">
            <h2 className="text-[16px] font-semibold text-slate-900">
              Traffic sources
            </h2>

            <p className="mt-1 text-[13px] text-slate-500">
              Where website sessions
              are coming from.
            </p>

            <div className="mt-4 divide-y divide-[#edf0f5]">
              {analytics
                .traffic_sources
                ?.length ? (
                analytics.traffic_sources.map(
                  (source) => (
                    <div
                      key={
                        source.source
                      }
                      className="grid grid-cols-[minmax(0,1fr)_90px_80px] items-center gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-800">
                          {
                            source.label
                          }
                        </p>

                        <div className="mt-2 h-1.5 overflow-hidden bg-slate-100">
                          <div
                            className="h-full bg-slate-400"
                            style={{
                              width: `${Math.max(source.percentage, 2)}%`,
                            }}
                          />
                        </div>
                      </div>

                      <span className="text-right text-[13px] text-slate-500">
                        {
                          source.percentage
                        }
                        %
                      </span>

                      <span className="text-right text-[14px] font-semibold text-slate-900">
                        {number(
                          source.sessions,
                        )}
                      </span>
                    </div>
                  ),
                )
              ) : (
                <p className="py-6 text-[13px] text-slate-400">
                  No attribution
                  data yet.
                </p>
              )}
            </div>
          </div>

          {/* VIZO ATTRIBUTION */}
          <div className="px-5 py-4">
            <h2 className="text-[16px] font-semibold text-slate-900">
              Vizo contribution
            </h2>

            <p className="mt-1 text-[13px] text-slate-500">
              Activity directly
              attributed to Vizo
              discovery, advertising
              or referrals.
            </p>

            <dl className="mt-4 grid grid-cols-2 border border-[#edf0f5]">
              {[
                [
                  "Sessions",
                  analytics
                    .vizo_generated
                    ?.sessions ?? 0,
                ],
                [
                  "Page views",
                  analytics
                    .vizo_generated
                    ?.page_views ?? 0,
                ],
                [
                  "Service views",
                  analytics
                    .vizo_generated
                    ?.service_views ??
                    0,
                ],
                [
                  "Customer actions",
                  analytics
                    .vizo_generated
                    ?.customer_actions ??
                    0,
                ],
              ].map(
                (
                  [label, value],
                  index,
                ) => (
                  <div
                    key={
                      String(label)
                    }
                    className={`px-4 py-3 ${
                      index % 2 === 1
                        ? "border-l border-[#edf0f5]"
                        : ""
                    } ${
                      index > 1
                        ? "border-t border-[#edf0f5]"
                        : ""
                    }`}
                  >
                    <dt className="text-[12px] text-slate-400">
                      {label}
                    </dt>

                    <dd className="mt-1 text-[18px] font-semibold text-slate-900">
                      {number(
                        Number(
                          value,
                        ),
                      )}
                    </dd>
                  </div>
                ),
              )}
            </dl>

            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  Booking
                </span>
                <strong className="font-semibold text-slate-800">
                  {number(
                    analytics
                      .vizo_generated
                      ?.booking_clicks ??
                      0,
                  )}
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  WhatsApp
                </span>
                <strong className="font-semibold text-slate-800">
                  {number(
                    analytics
                      .vizo_generated
                      ?.whatsapp_clicks ??
                      0,
                  )}
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Phone
                </span>
                <strong className="font-semibold text-slate-800">
                  {number(
                    analytics
                      .vizo_generated
                      ?.phone_clicks ??
                      0,
                  )}
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Directions
                </span>
                <strong className="font-semibold text-slate-800">
                  {number(
                    analytics
                      .vizo_generated
                      ?.directions_clicks ??
                      0,
                  )}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* PAGES + EVENTS */}
        <div className="grid xl:grid-cols-2">
          {/* TOP PAGES */}
          <div className="border-b border-[#e8ebf1] px-5 py-4 xl:border-b-0 xl:border-r">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-slate-900">
                  Top pages
                </h2>

                <p className="mt-1 text-[13px] text-slate-500">
                  Pages receiving
                  the most events.
                </p>
              </div>

              <span className="text-[12px] text-slate-400">
                Top 6
              </span>
            </div>

            <div className="mt-3">
              {analytics.top_pages
                .slice(0, 6)
                .map(
                  (
                    page,
                    index,
                  ) => (
                    <div
                      key={
                        page.page_url
                      }
                      className="grid grid-cols-[30px_minmax(0,1fr)_70px] items-center gap-3 border-b border-[#edf0f5] py-3 last:border-b-0"
                    >
                      <span className="text-[12px] text-slate-400">
                        {index + 1}
                      </span>

                      <div className="min-w-0">
                        <p
                          title={
                            page.page_url
                          }
                          className="truncate text-[13px] font-medium text-slate-800"
                        >
                          {
                            page.page_url
                          }
                        </p>

                        {page.page_host ? (
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {
                              page.page_host
                            }
                          </p>
                        ) : null}
                      </div>

                      <span className="text-right text-[14px] font-semibold text-slate-900">
                        {number(
                          page.events,
                        )}
                      </span>
                    </div>
                  ),
                )}
            </div>
          </div>

          {/* RECENT EVENTS */}
          <div className="px-5 py-4">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-slate-900">
                  Recent activity
                </h2>

                <p className="mt-1 text-[13px] text-slate-500">
                  Latest events
                  received through
                  Website Connect.
                </p>
              </div>

              <span className="text-[12px] text-slate-400">
                Latest 6
              </span>
            </div>

            <div className="mt-3">
              {analytics
                .recent_events
                .slice(0, 6)
                .map(
                  (
                    event,
                    index,
                  ) => (
                    <RecentEventRow
                      key={`${event.event_type}-${event.occurred_at}-${index}`}
                      event={event}
                    />
                  ),
                )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
