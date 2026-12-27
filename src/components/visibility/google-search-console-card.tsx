"use client";

import {
  Search,
  RefreshCw,
  CheckCircle2,
  LoaderCircle,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import {
  getGoogleVisibility,
} from "@/services/google-visibility.service";

import {
  getGoogleSearchConsoleStatus,
  getGoogleSearchConsolePerformance,
  getGoogleSearchConsoleProperties,
  selectGoogleSearchConsoleProperty,
  startGoogleSearchConsoleConnection,
  getGoogleSearchConsoleError,
} from "@/services/google-search-console.service";

import type {
  GoogleSearchConsoleStatus,
  GoogleSearchConsolePerformanceResult,
  GoogleSearchConsoleProperty,
} from "@/types/google-search-console";

import type {
  HostedGoogleVisibilityData,
} from "@/types/google-visibility";

import {
  HostedGoogleVisibilityPanel,
} from "./hosted-google-visibility-panel";

import { api } from "@/lib/api";

interface Props {
  businessId: string;
}

interface SitemapStatus {
  eligible: boolean;
  submitted: boolean;
  http_status: number | null;
  url: string | null;
  last_submitted_at: string | null;
}

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50";

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <p className="text-xs font-medium text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">
        {value}
      </p>
    </div>
  );
}

export function GoogleSearchConsoleCard({
  businessId,
}: Props) {
  return (
    <GoogleSearchContent
      key={businessId}
      businessId={businessId}
    />
  );
}

function GoogleSearchContent({
  businessId,
}: Props) {
  const [hosted, setHosted] =
    useState<HostedGoogleVisibilityData | null>(null);

  const [status, setStatus] =
    useState<GoogleSearchConsoleStatus | null>(null);

  const [performance, setPerformance] =
    useState<GoogleSearchConsolePerformanceResult | null>(null);

  const [properties, setProperties] =
    useState<GoogleSearchConsoleProperty[]>([]);

  const [sitemap, setSitemap] =
    useState<SitemapStatus | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [showExternal, setShowExternal] = useState(false);

  function refresh() {
    setLoading(true);
    setError("");
    setVersion((value) => value + 1);
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        // Resolve hosted monitoring before individual OAuth.
        const visibility =
          await getGoogleVisibility(businessId);

        if (!active) return;

        if (!visibility.hosted) {
          throw new Error(
            "Hosted monitoring status is unavailable."
          );
        }

        setHosted(visibility.hosted);

        if (visibility.hosted.eligible) {
          try {
            const response = await api.get<{
              data: {
                summary: {
                  hosted_sitemap?: SitemapStatus;
                };
              };
            }>(
              `/businesses/${businessId}/visibility-activity`
            );

            if (active) {
              setSitemap(
                response.data.data.summary.hosted_sitemap ?? null
              );
            }
          } catch {
            if (active) setSitemap(null);
          }
        }

        const connection =
          await getGoogleSearchConsoleStatus(businessId);

        if (!active) return;

        setStatus(connection);
        setPerformance(null);
        setProperties([]);

        // Reading an authorized property does not require
        // administrator-only property discovery.
        if (
          connection.connected
          && connection.site_url
          && (!visibility.hosted.eligible || showExternal)
        ) {
          const result =
            await getGoogleSearchConsolePerformance(
              businessId,
              28
            );

          if (active) {
            if (result.site_url !== connection.site_url) {
              throw new Error(
                "Google returned an unexpected property."
              );
            }

            setPerformance(result);
          }
        } else if (
          !visibility.hosted.eligible
          && connection.connected
          && connection.can_configure
          && !connection.site_url
        ) {
          const result =
            await getGoogleSearchConsoleProperties(
              businessId
            );

          if (active) setProperties(result);
        }
      } catch (failure) {
        if (active) {
          setError(
            getGoogleSearchConsoleError(
              failure,
              "Google information is temporarily unavailable."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [businessId, version, showExternal]);

  async function connect() {
    if (!status?.can_configure || hosted?.eligible) return;

    try {
      setBusy(true);
      setError("");

      const result =
        await startGoogleSearchConsoleConnection(
          businessId
        );

      const destination = new URL(result);

      if (
        destination.origin !== "https://accounts.google.com"
        || destination.username
        || destination.password
      ) {
        throw new Error(
          "Unexpected Google authorization destination."
        );
      }

      window.location.assign(destination.href);
    } catch (failure) {
      setError(
        getGoogleSearchConsoleError(
          failure,
          "Unable to configure Google."
        )
      );

      setBusy(false);
    }
  }

  async function selectProperty(siteUrl: string) {
    if (
      !siteUrl
      || !status?.can_configure
      || hosted?.eligible
    ) return;

    try {
      setBusy(true);

      await selectGoogleSearchConsoleProperty(
        businessId,
        siteUrl
      );

      refresh();
    } catch (failure) {
      setError(
        getGoogleSearchConsoleError(
          failure,
          "Unable to select Google property."
        )
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <LoaderCircle size={18} className="animate-spin" />
          Loading Google Search Console...
        </div>
      </section>
    );
  }

  const rows = performance?.performance.rows ?? [];

  const totals = rows.reduce<{
    clicks: number;
    impressions: number;
  }>(
    (result, row) => ({
      clicks: result.clicks + (row.clicks ?? 0),
      impressions:
        result.impressions + (row.impressions ?? 0),
    }),
    { clicks: 0, impressions: 0 }
  );

  const measured = performance !== null;

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
              <Search size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-950">
                Google Search Console
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Genuine Google search performance for your business.
              </p>
            </div>
          </div>

          <button
            type="button"
            className={buttonClass}
            onClick={refresh}
            disabled={busy}
          >
            <RefreshCw size={15} />
            Refresh report
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
          >
            {error}
          </div>
        )}
      </div>

      {hosted?.eligible && (
        <>
          <HostedGoogleVisibilityPanel data={hosted} />

          <div className="px-5 pb-5 sm:px-7">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {sitemap?.submitted ? (
                  <CheckCircle2
                    size={18}
                    className="text-emerald-600"
                  />
                ) : (
                  <ShieldCheck
                    size={18}
                    className="text-slate-500"
                  />
                )}

                {sitemap?.submitted
                  ? "Google sitemap submitted"
                  : "Automatic sitemap monitoring"}
              </div>

              {sitemap?.url && (
                <a
                  href={sitemap.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block break-all text-sm text-blue-600"
                >
                  {sitemap.url}
                </a>
              )}

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Vizo checks new and changed sitemaps daily.
                Sitemap acceptance does not confirm page indexing.
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Google performance synchronization is scheduled
                daily at 07:30 Rwanda time.
              </p>
            </div>
          </div>
        </>
      )}

      {hosted?.eligible &&
        status?.connected &&
        status.site_url && (
          <div className="border-t border-slate-100 px-5 py-4 sm:px-7">
            <button
              type="button"
              className={buttonClass}
              onClick={() => {
                setLoading(true);
                setShowExternal((value) => !value);
              }}
            >
              {showExternal
                ? "Hide external website report"
                : "View external website report"}
            </button>
          </div>
      )}

      {(!hosted?.eligible || showExternal) &&
        status?.connected &&
        status.site_url && (
          <div className="space-y-5 border-t border-slate-100 p-5 sm:p-7">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Authorized external Google property
              </p>
              <p className="mt-2 break-all text-sm font-semibold">
                {status.site_url}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric
                label="Reported query clicks"
                value={measured ? totals.clicks.toLocaleString() : "—"}
              />
              <Metric
                label="Reported query impressions"
                value={measured ? totals.impressions.toLocaleString() : "—"}
              />
              <Metric
                label="Reported queries"
                value={measured ? rows.length.toLocaleString() : "—"}
              />
              <Metric
                label="Reporting period"
                value={measured ? `${performance.days} days` : "—"}
              />
            </div>

            <p className="text-xs text-slate-500">
              Query totals may exclude searches that Google does not disclose.
            </p>

            {rows.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[550px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="p-3">Search query</th>
                      <th className="p-3">Clicks</th>
                      <th className="p-3">Impressions</th>
                      <th className="p-3">CTR</th>
                      <th className="p-3">Position</th>
                    </tr>
                  </thead>

                  <tbody>
                    {rows.slice(0, 20).map((row, index) => (
                      <tr
                        key={`${row.keys?.[0] ?? "query"}-${index}`}
                        className="border-t border-slate-100"
                      >
                        <td className="p-3 font-medium">
                          {row.keys?.[0] ?? "Unknown"}
                        </td>
                        <td className="p-3">{row.clicks ?? "—"}</td>
                        <td className="p-3">{row.impressions ?? "—"}</td>
                        <td className="p-3">
                          {typeof row.ctr === "number"
                            ? `${(row.ctr * 100).toFixed(1)}%`
                            : "—"}
                        </td>
                        <td className="p-3">
                          {row.position
                            ? row.position.toFixed(1)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
      )}

      {hosted && !hosted.eligible &&
        !status?.site_url && (
          <div className="space-y-4 p-5 sm:p-7">
            <HostedGoogleVisibilityPanel data={hosted} />

            {status?.can_configure ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  className={buttonClass}
                  onClick={() => void connect()}
                >
                  <ExternalLink size={15} />
                  Configure external Google connection
                </button>

                {status.connected && properties.length > 0 && (
                  <select
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                    defaultValue=""
                    disabled={busy}
                    onChange={(event) =>
                      void selectProperty(event.target.value)
                    }
                  >
                    <option value="">Select authorized property</option>

                    {properties.map((property) => (
                      <option
                        key={property.site_url}
                        value={property.site_url}
                      >
                        {property.site_url}
                      </option>
                    ))}
                  </select>
                )}
              </>
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                Published Vizo-hosted websites are monitored
                automatically. External Google connections
                require administrator approval.
              </p>
            )}
          </div>
      )}
    </section>
  );
}
