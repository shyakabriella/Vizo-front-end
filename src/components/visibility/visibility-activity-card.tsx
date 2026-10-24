"use client";

import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  ExternalLink,
  FileSearch,
  Globe2,
  LoaderCircle,
  RefreshCw,
  SearchCheck,
  Send,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  getVisibilityActivity,
  getVisibilityActivityError,
} from "@/services/visibility-activity.service";
import type {
  VisibilityActivityData,
  VisibilityActivityItem,
} from "@/types/visibility-activity";

interface VisibilityActivityCardProps {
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

function providerLabel(provider: string): string {
  switch (provider) {
    case "indexnow":
      return "IndexNow";

    case "google_search_console":
      return "Google Search Console";

    default:
      return provider
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
  }
}

function triggerLabel(trigger: string): string {
  switch (trigger) {
    case "offering.created":
      return "Offering published";

    case "offering.updated":
      return "Offering updated";

    case "offering.deleted":
      return "Offering removed";

    case "business.created":
      return "Business published";

    case "business.updated":
      return "Business updated";

    case "sitemap.submitted":
      return "Sitemap submitted";

    default:
      return trigger
        .replaceAll(".", " ")
        .replaceAll("_", " ")
        .split(" ")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
  }
}

function statusClasses(status: string): string {
  switch (status) {
    case "submitted":
      return "bg-emerald-50 text-emerald-700";

    case "failed":
      return "bg-red-50 text-red-700";

    case "skipped":
      return "bg-amber-50 text-amber-700";

    case "processing":
      return "bg-blue-50 text-blue-700";

    default:
      return "bg-slate-100 text-slate-700";
  }
}

function activityUrl(activity: VisibilityActivityItem): string | null {
  const specificUrl = activity.urls
    .slice()
    .reverse()
    .find((url) => !url.endsWith("/business") && !url.endsWith("/sitemap.xml"));

  return specificUrl ?? activity.urls[0] ?? null;
}

export function VisibilityActivityCard({
  businessId,
}: VisibilityActivityCardProps) {
  const [data, setData] = useState<VisibilityActivityData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getVisibilityActivity(businessId);

      setData(result);
    } catch (requestError) {
      setError(
        getVisibilityActivityError(
          requestError,
          "Unable to load visibility activity.",
        ),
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
          Loading visibility activity...
        </div>
      </section>
    );
  }

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600">
              <Send size={21} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-black text-slate-950">
                Visibility distribution activity
              </h2>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                See how Vizo publishes, distributes, and monitors your public
                business information.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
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
            No visibility activity is available.
          </p>
        </div>
      ) : (
        <div className="p-5 sm:p-7">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={Globe2}
              label="Pages tracked"
              value={String(data.summary.google_tracking.tracked_pages)}
              description={`${data.summary.google_tracking.tracked_offerings} offering pages`}
            />

            <SummaryCard
              icon={Send}
              label="IndexNow"
              value={
                data.summary.indexnow.latest_status === "submitted"
                  ? "Accepted"
                  : (data.summary.indexnow.latest_status ?? "Not submitted")
              }
              description={
                data.summary.indexnow.latest_http_status
                  ? `HTTP ${data.summary.indexnow.latest_http_status}`
                  : "No HTTP result yet"
              }
            />

            <SummaryCard
              icon={SearchCheck}
              label="Google tracking"
              value={
                data.summary.google_tracking.tracked_pages > 0
                  ? "Active"
                  : "Waiting"
              }
              description={`Last sync ${formatDate(
                data.summary.google_tracking.last_synced_at,
              )}`}
            />

            <SummaryCard
              icon={FileSearch}
              label="Website sitemap"
              value={
                data.summary.sitemap.submitted ? "Submitted" : "Not submitted"
              }
              description={
                data.summary.sitemap.http_status
                  ? `Google HTTP ${data.summary.sitemap.http_status}`
                  : "No submission result"
              }
            />
          </div>

          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex gap-3">
              <CircleAlert
                className="mt-0.5 shrink-0 text-blue-600"
                size={18}
              />

              <p className="text-sm leading-6 text-blue-800">
                Accepted submissions confirm that the notification was received.
                They do not guarantee indexing or a specific Google ranking.
              </p>
            </div>
          </div>

          {data.summary.sitemap.url && (
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                Connected website sitemap
              </p>

              <a
                href={data.summary.sitemap.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex max-w-full items-center gap-2 break-all text-sm font-black text-blue-600"
              >
                {data.summary.sitemap.url}
                <ExternalLink className="shrink-0" size={14} />
              </a>
            </div>
          )}

          <div className="mt-8">
            <div>
              <h3 className="font-black text-slate-950">
                Recent visibility activity
              </h3>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Recent distribution and search visibility actions recorded by
                Vizo.
              </p>
            </div>

            {data.activity.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-200 p-5 text-sm font-semibold text-slate-500">
                No activity has been recorded yet.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                {data.activity.map((activity) => {
                  const url = activityUrl(activity);

                  const successful = activity.status === "submitted";

                  return (
                    <div key={activity.public_id} className="p-4 sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 gap-3">
                          <div
                            className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${
                              successful
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {successful ? (
                              <CheckCircle2 size={18} />
                            ) : (
                              <Clock3 size={18} />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-black text-slate-900">
                                {triggerLabel(activity.trigger)}
                              </p>

                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-black capitalize ${statusClasses(
                                  activity.status,
                                )}`}
                              >
                                {activity.status}
                              </span>
                            </div>

                            <p className="mt-1 text-sm font-semibold text-slate-500">
                              {providerLabel(activity.provider)}

                              {activity.http_status
                                ? ` · HTTP ${activity.http_status}`
                                : ""}
                            </p>

                            {url && (
                              <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-flex max-w-full items-center gap-1.5 break-all text-xs font-bold text-blue-600"
                              >
                                {url}
                                <ExternalLink className="shrink-0" size={12} />
                              </a>
                            )}

                            {activity.error_message && (
                              <p className="mt-2 text-xs font-semibold text-red-600">
                                {activity.error_message}
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="shrink-0 text-xs font-semibold text-slate-400">
                          {formatDate(
                            activity.completed_at ?? activity.created_at,
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
}: {
  icon: typeof Globe2;
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon size={16} />

        <p className="text-xs font-black uppercase tracking-wider">{label}</p>
      </div>

      <p className="mt-3 break-words text-xl font-black text-slate-950">
        {value}
      </p>

      <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}
