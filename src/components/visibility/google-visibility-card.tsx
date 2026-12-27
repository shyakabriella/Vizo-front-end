"use client";

import {
  ExternalLink,
  Eye,
  LoaderCircle,
  MousePointerClick,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  getGoogleVisibility,
  getGoogleVisibilityError,
} from "@/services/google-visibility.service";
import type { GoogleVisibilityData } from "@/types/google-visibility";
import { HostedGoogleVisibilityPanel } from "./hosted-google-visibility-panel";

interface GoogleVisibilityCardProps {
  businessId: string;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en").format(Math.round(value));
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatPosition(value: number): string {
  if (!value || value <= 0) {
    return "—";
  }

  return value.toFixed(1);
}

function formatDate(value: string | null): string {
  if (!value) {
    return "Not synced yet";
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

export function GoogleVisibilityCard({
  businessId,
}: GoogleVisibilityCardProps) {
  return (
    <GoogleVisibilityContent
      key={businessId}
      businessId={businessId}
    />
  );
}

function GoogleVisibilityContent({
  businessId,
}: GoogleVisibilityCardProps) {
  const [visibility, setVisibility] = useState<GoogleVisibilityData | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedSource, setSelectedSource] =
    useState<"directory" | "hosted" | null>(null);

  const activeSource = selectedSource ??
    (visibility?.hosted?.eligible ? "hosted" : "directory");


  const [refreshVersion, setRefreshVersion] = useState(0);

  function refresh() {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  }

  useEffect(() => {
    const controller = new AbortController();

    getGoogleVisibility(businessId)
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }

        setVisibility(result);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setVisibility(null);

        setError(
          getGoogleVisibilityError(
            requestError,
            "Unable to load Google visibility.",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [businessId, refreshVersion]);

  const latest = visibility?.latest ?? null;

  const queryCount = useMemo(() => latest?.top_queries?.length ?? 0, [latest]);

  const offeringData = visibility?.offerings ?? null;

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Loading Vizo Google visibility...
        </div>
      </section>
    );
  }

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-600">
              <TrendingUp size={22} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-950">
                  Google Visibility
                </h2>

                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700">
                  Google Search Console
                </span>
              </div>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Monitor your hosted website, business profile,
                products and services in Google Search.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-violet-300 hover:text-violet-700"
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

      <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-4 sm:px-7">
        <button
          type="button"
          aria-pressed={activeSource === "hosted"}
          onClick={() => setSelectedSource("hosted")}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeSource === "hosted"
              ? "bg-violet-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Hosted website
        </button>

        <button
          type="button"
          aria-pressed={activeSource === "directory"}
          onClick={() => setSelectedSource("directory")}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeSource === "directory"
              ? "bg-violet-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Vizo directory
        </button>
      </div>

      {activeSource === "hosted" ? (
        <HostedGoogleVisibilityPanel
          data={visibility?.hosted}
        />
      ) : !visibility?.available || !latest ? (
        <div className="p-5 sm:p-7">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="font-black text-amber-900">
              Google visibility data is not available yet
            </p>

            <p className="mt-2 text-sm leading-6 text-amber-700">
              Google performance will appear after Vizo completes
              its first synchronization for these public pages.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-7">
          <div className="rounded-2xl bg-slate-50 p-4 sm:p-5">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-400">
              Main Vizo business page
            </p>

            {visibility.page_url && (
              <a
                href={visibility.page_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex max-w-full items-center gap-2 break-all text-sm font-black text-blue-600 transition hover:text-blue-700"
              >
                {visibility.page_url}

                <ExternalLink className="shrink-0" size={15} />
              </a>
            )}

            <p className="mt-2 text-xs font-semibold text-slate-500">
              Last synced {formatDate(latest.synced_at)}
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Metric
              icon={Eye}
              label="Impressions"
              value={formatNumber(latest.impressions)}
              change={visibility.change.impressions}
            />

            <Metric
              icon={MousePointerClick}
              label="Google clicks"
              value={formatNumber(latest.clicks)}
              change={visibility.change.clicks}
            />

            <Metric
              icon={TrendingUp}
              label="CTR"
              value={formatPercent(latest.ctr)}
            />

            <Metric
              icon={Search}
              label="Average position"
              value={formatPosition(latest.position)}
              change={visibility.change.position}
            />

            <Metric
              icon={Search}
              label="Search queries"
              value={formatNumber(queryCount)}
            />
          </div>

          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-bold text-blue-900">Reporting period</p>

            <p className="mt-1 text-sm text-blue-700">
              {latest.period_start} to {latest.period_end}
            </p>
          </div>

          <div className="mt-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-base font-black text-slate-950">
                  Google visibility by offering
                </h3>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  Each published offering has its own Vizo page and is measured
                  separately in Google Search.
                </p>
              </div>

              {offeringData?.available && (
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700">
                    {formatNumber(offeringData.total_pages)} pages
                  </span>

                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-black text-blue-700">
                    {formatNumber(offeringData.totals.impressions)} impressions
                  </span>

                  <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-black text-violet-700">
                    {formatNumber(offeringData.totals.clicks)} clicks
                  </span>
                </div>
              )}
            </div>

            {!offeringData?.available || offeringData.pages.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-200 p-5">
                <p className="font-black text-slate-900">
                  No offering visibility data yet
                </p>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Vizo will start showing each published offering after its
                  first Google visibility sync.
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Offering</th>

                      <th className="px-4 py-3">Top reported query</th>

                      <th className="px-4 py-3">Impressions</th>

                      <th className="px-4 py-3">Clicks</th>

                      <th className="px-4 py-3">CTR</th>

                      <th className="px-4 py-3">Avg. position</th>

                      <th className="px-4 py-3">Page</th>
                    </tr>
                  </thead>

                  <tbody>
                    {offeringData.pages.map((page) => {
                      const topQuery = page.top_queries?.[0];

                      return (
                        <tr
                          key={page.page_url}
                          className="border-t border-slate-100"
                        >
                          <td className="px-4 py-4">
                            <p className="font-black text-slate-900">
                              {page.name ?? "Offering"}
                            </p>

                            <p className="mt-1 text-xs font-semibold text-slate-400">
                              Synced {formatDate(page.synced_at)}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {topQuery?.query ?? "Not reported yet"}
                          </td>

                          <td className="px-4 py-4 font-bold text-slate-800">
                            {formatNumber(page.impressions)}
                          </td>

                          <td className="px-4 py-4 font-bold text-slate-800">
                            {formatNumber(page.clicks)}
                          </td>

                          <td className="px-4 py-4 text-slate-700">
                            {formatPercent(page.ctr)}
                          </td>

                          <td className="px-4 py-4 text-slate-700">
                            {formatPosition(page.position)}
                          </td>

                          <td className="px-4 py-4">
                            <a
                              href={page.page_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 font-black text-blue-600 transition hover:text-blue-700"
                            >
                              Open
                              <ExternalLink size={14} />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {latest.top_queries.length > 0 ? (
            <div className="mt-8">
              <h3 className="font-black text-slate-950">
                Searches finding the main Vizo page
              </h3>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                These are Google queries reported for the main public business
                page.
              </p>

              <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Query</th>

                      <th className="px-4 py-3">Clicks</th>

                      <th className="px-4 py-3">Impressions</th>

                      <th className="px-4 py-3">CTR</th>

                      <th className="px-4 py-3">Position</th>
                    </tr>
                  </thead>

                  <tbody>
                    {latest.top_queries.slice(0, 10).map((query) => (
                      <tr
                        key={query.query}
                        className="border-t border-slate-100"
                      >
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {query.query}
                        </td>

                        <td className="px-4 py-3">
                          {formatNumber(query.clicks)}
                        </td>

                        <td className="px-4 py-3">
                          {formatNumber(query.impressions)}
                        </td>

                        <td className="px-4 py-3">
                          {formatPercent(query.ctr)}
                        </td>

                        <td className="px-4 py-3">
                          {formatPosition(query.position)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-slate-200 p-5">
              <p className="font-black text-slate-900">No Google queries yet</p>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Google has not reported search queries for the main Vizo
                business page yet. This is normal for newly published pages.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  change,
}: {
  icon: typeof Eye;
  label: string;
  value: string;
  change?: number | null;
}) {
  const hasChange = typeof change === "number" && change !== 0;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon size={16} />

        <p className="text-xs font-bold uppercase tracking-wider">{label}</p>
      </div>

      <p className="mt-3 text-2xl font-black text-slate-950">{value}</p>

      {hasChange && (
        <p
          className={`mt-2 text-xs font-black ${
            change > 0 ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {change > 0 ? "+" : ""}
          {change.toFixed(Number.isInteger(change) ? 0 : 1)} vs previous
          snapshot
        </p>
      )}
    </div>
  );
}
