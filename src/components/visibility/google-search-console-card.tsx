"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  getGoogleSearchConsoleError,
  getGoogleSearchConsolePerformance,
  getGoogleSearchConsoleProperties,
  getGoogleSearchConsoleStatus,
  selectGoogleSearchConsoleProperty,
  startGoogleSearchConsoleConnection,
} from "@/services/google-search-console.service";
import type {
  GoogleSearchConsolePerformanceResult,
  GoogleSearchConsoleProperty,
  GoogleSearchConsoleStatus,
} from "@/types/google-search-console";

interface GoogleSearchConsoleCardProps {
  businessId: string;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en").format(Math.round(value));
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function GoogleSearchConsoleCard({
  businessId,
}: GoogleSearchConsoleCardProps) {
  const [status, setStatus] = useState<GoogleSearchConsoleStatus | null>(null);

  const [properties, setProperties] = useState<GoogleSearchConsoleProperty[]>(
    [],
  );

  const [performance, setPerformance] =
    useState<GoogleSearchConsolePerformanceResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [savingProperty, setSavingProperty] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const currentStatus = await getGoogleSearchConsoleStatus(businessId);

      setStatus(currentStatus);

      if (!currentStatus.connected) {
        setProperties([]);
        setPerformance(null);
        return;
      }

      const availableProperties =
        await getGoogleSearchConsoleProperties(businessId);

      setProperties(availableProperties);

      if (currentStatus.site_url) {
        const result = await getGoogleSearchConsolePerformance(businessId, 28);

        setPerformance(result);
      } else {
        setPerformance(null);
      }
    } catch (requestError) {
      setError(
        getGoogleSearchConsoleError(
          requestError,
          "Unable to load Google Search Console.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const result = params.get("google_search_console");

    if (result === "connected" || result === "error") {
      const cleanUrl = window.location.pathname;

      window.history.replaceState({}, "", cleanUrl);

      void load();
    }
  }, [load]);

  const summary = useMemo(() => {
    const rows = performance?.performance.rows ?? [];

    return rows.reduce<{
      clicks: number;
      impressions: number;
    }>(
      (totals, row) => ({
        clicks: totals.clicks + (row.clicks ?? 0),

        impressions: totals.impressions + (row.impressions ?? 0),
      }),
      {
        clicks: 0,
        impressions: 0,
      },
    );
  }, [performance]);

  async function connectGoogle() {
    try {
      setConnecting(true);
      setError("");

      const authorizationUrl =
        await startGoogleSearchConsoleConnection(businessId);

      window.location.assign(authorizationUrl);
    } catch (requestError) {
      setConnecting(false);

      setError(
        getGoogleSearchConsoleError(
          requestError,
          "Unable to start Google connection.",
        ),
      );
    }
  }

  async function selectProperty(siteUrl: string) {
    if (!siteUrl) {
      return;
    }

    try {
      setSavingProperty(true);
      setError("");

      await selectGoogleSearchConsoleProperty(businessId, siteUrl);

      await load();
    } catch (requestError) {
      setError(
        getGoogleSearchConsoleError(
          requestError,
          "Unable to select Search Console property.",
        ),
      );
    } finally {
      setSavingProperty(false);
    }
  }

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Loading Google Search Console...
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
              <Search size={22} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-950">
                  Google Search Console
                </h2>

                {status?.connected && !error && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700">
                    <CheckCircle2 size={13} />
                    Connected
                  </span>
                )}

                {status?.connected && error && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-700">
                    <AlertTriangle size={13} />
                    Reconnect required
                  </span>
                )}
              </div>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Connect verified Google Search Console data to measure real
                clicks, impressions, search queries and ranking position.
              </p>
            </div>
          </div>

          {!status?.connected ? (
            <button
              type="button"
              disabled={connecting}
              onClick={() => void connectGoogle()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-black text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {connecting ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <ExternalLink size={17} />
              )}

              {connecting ? "Connecting..." : "Connect Google"}
            </button>
          ) : error ? (
            <button
              type="button"
              disabled={connecting}
              onClick={() => void connectGoogle()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 text-sm font-black text-white transition hover:bg-amber-700 disabled:opacity-50"
            >
              {connecting ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <ExternalLink size={17} />
              )}

              {connecting ? "Reconnecting..." : "Reconnect Google"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          )}
        </div>

        {error && (
          <div
            className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${
              status?.connected
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {status?.connected ? (
              <>
                <p className="font-black">
                  Google Search Console needs to be reconnected.
                </p>

                <p className="mt-1 font-semibold">
                  The current Google authorization can no longer load Search
                  Console data. Reconnect Google to resume visibility tracking.
                </p>
              </>
            ) : (
              error
            )}
          </div>
        )}
      </div>

      {status?.connected && (
        <div className="p-5 sm:p-7">
          {!status.site_url ? (
            <div>
              <p className="font-black text-slate-950">
                Choose your Search Console property
              </p>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Select the verified website that belongs to this Vizo business.
              </p>

              <select
                defaultValue=""
                disabled={savingProperty}
                onChange={(event) => void selectProperty(event.target.value)}
                className="mt-4 h-12 w-full max-w-xl rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="">Select a website</option>

                {properties.map((property) => (
                  <option key={property.site_url} value={property.site_url}>
                    {property.site_url}
                  </option>
                ))}
              </select>

              {properties.length === 0 && (
                <p className="mt-4 text-sm font-semibold text-amber-700">
                  This Google account does not currently expose any Search
                  Console properties.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-400">
                  Connected property
                </p>

                <p className="mt-2 break-all font-black text-slate-900">
                  {status.site_url}
                </p>

                {status.permission_level && (
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    Permission: {status.permission_level}
                  </p>
                )}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Metric
                  label="Google clicks"
                  value={formatNumber(summary.clicks)}
                />

                <Metric
                  label="Impressions"
                  value={formatNumber(summary.impressions)}
                />

                <Metric
                  label="Queries"
                  value={formatNumber(
                    performance?.performance.rows?.length ?? 0,
                  )}
                />

                <Metric
                  label="Period"
                  value={`${performance?.days ?? 28} days`}
                />
              </div>

              {!!performance?.performance.rows?.length && (
                <div className="mt-6">
                  <h3 className="font-black text-slate-950">
                    Top Google searches
                  </h3>

                  <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full min-w-[650px] text-left text-sm">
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
                        {performance.performance.rows
                          .slice(0, 10)
                          .map((row, index) => (
                            <tr
                              key={`${row.keys?.[0] ?? "query"}-${index}`}
                              className="border-t border-slate-100"
                            >
                              <td className="px-4 py-3 font-bold text-slate-800">
                                {row.keys?.[0] ?? "Unknown"}
                              </td>

                              <td className="px-4 py-3">
                                {formatNumber(row.clicks ?? 0)}
                              </td>

                              <td className="px-4 py-3">
                                {formatNumber(row.impressions ?? 0)}
                              </td>

                              <td className="px-4 py-3">
                                {formatPercent(row.ctr ?? 0)}
                              </td>

                              <td className="px-4 py-3">
                                {(row.position ?? 0).toFixed(1)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-black text-slate-950">{value}</p>
    </div>
  );
}
