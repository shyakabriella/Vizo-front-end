"use client";

import {
  Globe,
  ShieldCheck,
  Eye,
  MousePointerClick,
  TrendingUp,
  Search,
  ExternalLink,
  Clock,
} from "lucide-react";

import type {
  HostedGoogleVisibilityData,
} from "@/types/google-visibility";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en").format(value);
}

function formatPosition(value: number) {
  return value > 0 ? value.toFixed(1) : "—";
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export function HostedGoogleVisibilityPanel({
  data,
}: {
  data?: HostedGoogleVisibilityData;
}) {
  if (!data?.eligible) {
    return (
      <div className="p-5 sm:p-7">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <Globe size={22} className="mb-3 text-slate-400" />
          <h3 className="font-bold text-slate-900">
            Hosted website monitoring
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Google monitoring becomes available when your
            Vizo-hosted website is published and its
            domain is verified.
          </p>
        </div>
      </div>
    );
  }

  const latest = data.latest;

  const metrics = [
    {
      label: "Impressions",
      icon: Eye,
      value: latest
        ? formatNumber(latest.impressions)
        : "—",
    },
    {
      label: "Google clicks",
      icon: MousePointerClick,
      value: latest
        ? formatNumber(latest.clicks)
        : "—",
    },
    {
      label: "Average position",
      icon: TrendingUp,
      value: latest
        ? formatPosition(latest.position)
        : "—",
    },
    {
      label: "CTR",
      icon: Search,
      value: latest
        ? formatPercent(latest.ctr)
        : "—",
    },
  ];

  return (
    <div className="space-y-6 p-5 sm:p-7">

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">

        <div className="min-w-0">

          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <ShieldCheck size={15} />
            Platform-managed Google monitoring
          </div>

          <p className="mt-2 break-all text-sm font-bold text-slate-950">
            {data.hostname}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            No individual Google connection required.
          </p>

        </div>

        {data.page_url && (
          <a
            href={data.page_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            Visit website
            <ExternalLink size={14} />
          </a>
        )}

      </div>

      {!latest && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
          <p className="text-sm font-bold text-blue-900">
            Awaiting first Google synchronization
          </p>
          <p className="mt-1 text-xs leading-5 text-blue-700">
            Your website is eligible. Performance data
            will appear after Vizo collects its first
            Google Search Console report.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({label, icon: Icon, value}) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 p-4"
          >
            <div className="flex items-center gap-2 text-slate-500">
              <Icon size={15} />
              <span className="text-xs font-semibold">
                {label}
              </span>
            </div>

            <p className="mt-3 text-2xl font-black text-slate-950">
              {value}
            </p>
          </div>
        ))}
      </div>

      {latest && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Clock size={14} />
          Reporting period:
          {" "}
          {latest.period_start}
          {" — "}
          {latest.period_end}
        </div>
      )}

      <div>
        <h3 className="text-sm font-black text-slate-950">
          Top performing website pages
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Individual pages reported by Google Search.
        </p>

        {data.pages.length === 0 ? (
          <div className="mt-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
            No page performance reported yet.
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[600px] text-left text-sm">

              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Page</th>
                  <th className="p-3">Impressions</th>
                  <th className="p-3">Clicks</th>
                  <th className="p-3">Position</th>
                </tr>
              </thead>

              <tbody>
                {data.pages.map((page) => (
                  <tr
                    key={page.page_url}
                    className="border-t border-slate-100"
                  >
                    <td className="p-3">
                      <a
                        href={page.page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 font-semibold text-blue-600"
                      >
                        {page.name || page.page_url}
                        <ExternalLink size={12} />
                      </a>
                    </td>
                    <td className="p-3">
                      {formatNumber(page.impressions)}
                    </td>
                    <td className="p-3">
                      {formatNumber(page.clicks)}
                    </td>
                    <td className="p-3">
                      {formatPosition(page.position)}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </div>

      <div>

        <h3 className="text-sm font-black text-slate-950">
          Top Google search queries
        </h3>

        {!latest?.top_queries?.length ? (
          <div className="mt-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
            Google has not reported search queries yet.
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Search query</th>
                  <th className="p-3">Impressions</th>
                  <th className="p-3">Clicks</th>
                  <th className="p-3">Position</th>
                </tr>
              </thead>

              <tbody>
                {latest.top_queries.slice(0, 20).map((query) => (
                  <tr
                    key={query.query}
                    className="border-t border-slate-100"
                  >
                    <td className="p-3 font-semibold text-slate-800">
                      {query.query}
                    </td>
                    <td className="p-3">
                      {formatNumber(query.impressions)}
                    </td>
                    <td className="p-3">
                      {formatNumber(query.clicks)}
                    </td>
                    <td className="p-3">
                      {formatPosition(query.position)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {latest?.synced_at && (
        <p className="text-xs text-slate-500">
          Last synchronized:{" "}
          {new Date(latest.synced_at).toLocaleString()}
        </p>
      )}

    </div>
  );
}
