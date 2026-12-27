"use client";

import { useState } from "react";

import {
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";

import { api } from "@/lib/api";

import {
  startGoogleSearchConsoleConnection,
} from "@/services/google-search-console.service";

import {
  hostedGooglePerformance,
  hostedGoogleSitemapResult,
  type HostedGooglePerformance,
  type SeoDashboardData,
} from "./seo-dashboard-contract";

import { errorMessage } from "./api";
import { button, field, Feedback } from "./ui";

type GoogleState =
  SeoDashboardData["providers"]["google"];

interface Props {
  endpoint: string;
  business: string;
  google: GoogleState;
  locked: boolean;
  onRefresh: () => Promise<void>;
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 p-4">
      <p className="text-xs font-medium text-slate-600">
        {label}
      </p>

      <p className="mt-2 break-words text-xl font-semibold text-slate-950">
        {value}
      </p>
    </div>
  );
}

export function SeoGoogle({
  endpoint,
  business,
  google,
  locked,
  onRefresh,
}: Props) {
  const [busy, setBusy] = useState<
    "connect" | "performance" | "sitemap" | "refresh" | null
  >(null);

  const [days, setDays] = useState(28);

  const [performance, setPerformance] =
    useState<HostedGooglePerformance | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [notice, setNotice] = useState("");

  const disabled = locked || busy !== null;

  const currentPerformance =
    performance?.property === google.property
      && (
        google.monitoring_mode !== "platform_managed"
        || performance?.hostname === google.hostname
      )
      && google.can_read_performance
      ? performance
      : null;

  const metrics =
    currentPerformance?.metrics ?? null;

  const platformManaged =
    google.monitoring_mode === "platform_managed";

  const matching =
    google.state === "matching_property";

  async function connect() {
    if (disabled || !google.can_manage || platformManaged) return;

    setBusy("connect");
    setError(null);
    setNotice("");

    try {
      const authorizationUrl =
        await startGoogleSearchConsoleConnection(
          business
        );

      const destination = new URL(
        authorizationUrl
      );

      if (
        destination.origin !==
          "https://accounts.google.com"
        || destination.username
        || destination.password
      ) {
        throw new Error(
          "Unexpected Google authorization destination."
        );
      }

      window.location.assign(
        destination.href
      );

    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(null);
    }
  }

  async function loadPerformance() {
    if (
      disabled
      || !google.can_read_performance
    ) return;

    setBusy("performance");
    setError(null);
    setNotice("");
    setPerformance(null);

    try {
      const response = await api.get(
        `${endpoint}/google/performance`,
        {
          params: { days },
        }
      );

      const result =
        hostedGooglePerformance.parse(
          response.data
        );

      if (
        result.property !== google.property
        || (platformManaged && result.hostname !== google.hostname)
      ) {
        throw new Error(
          "Google returned a different website property."
        );
      }

      setPerformance(result);

      setNotice(
        result.metrics
          ? "Google performance retrieved."
          : "Google returned no measured totals for this period."
      );

    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  }

  async function submitSitemap() {
    if (
      disabled
      || !google.can_submit_sitemap
    ) return;

    if (!window.confirm(
      "Submit the hosted website sitemap to Google Search Console?"
    )) return;

    setBusy("sitemap");
    setError(null);
    setNotice("");

    try {
      const response = await api.post(
        `${endpoint}/google/sitemap`
      );

      const result =
        hostedGoogleSitemapResult.parse(
          response.data
        );

      if (result.accepted) {
        setNotice(
          "Google accepted the sitemap submission request. " +
          "This does not confirm that any pages are indexed."
        );
      } else {
        setError(
          "Google did not confirm sitemap submission."
        );
      }

    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  }

  async function refreshConnection() {
    if (disabled) return;

    setBusy("refresh");
    setError(null);
    setNotice("");
    setPerformance(null);

    try {
      await onRefresh();

      setNotice(
        "Connection status refreshed."
      );

    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-5 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">

      <div className="flex flex-wrap items-start gap-3">

        <div className="rounded-lg bg-slate-100 p-3">
          <Search size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-950">
            Google Search Console
          </h3>

          <p className="mt-1 text-sm text-slate-600">
            Measure actual Google search performance for
            your eligible hosted website property.
          </p>
        </div>

        <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium">
          {platformManaged
            ? "Platform managed"
            : matching
              ? "Matching property"
            : google.connected
              ? "Property selection required"
              : "Not connected"}
        </span>

      </div>

      {platformManaged && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          Your website is monitored automatically by Vizo.
          No individual Google account connection is required.
        </p>
      )}

      <Feedback error={error} />

      {notice && (
        <p
          role="status"
          className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm"
        >
          {notice}
        </p>
      )}

      <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">

        <div>
          <dt className="text-slate-600">
            {platformManaged ? "Monitored website" : "Selected Google property"}
          </dt>

          <dd className="mt-1 break-all font-medium">
            {platformManaged
              ? google.hostname
              : google.selected_property || "No property selected"}
          </dd>
        </div>

        <div>
          <dt className="text-slate-600">
            {platformManaged ? "Monitoring" : "Permission"}
          </dt>

          <dd className="mt-1 break-words">
            {platformManaged
              ? "Managed automatically by Vizo"
              : google.permission_level || "Not available"}
          </dd>
        </div>

        <div className="sm:col-span-2">
          <dt className="text-slate-600">
            Eligible hosted properties
          </dt>

          <dd className="mt-1 space-y-1">
            {google.eligible_properties.length
              ? google.eligible_properties.map(
                  (property) => (
                    <p
                      key={property}
                      className="break-all font-medium"
                    >
                      {property}
                    </p>
                  )
                )
              : "An eligible hosting domain is required."}
          </dd>
        </div>

        <div>
          <dt className="text-slate-600">
            Last retrieval recorded
          </dt>

          <dd className="mt-1">
            {currentPerformance?.synced_at
              ? new Date(
                  currentPerformance.synced_at
                ).toLocaleString()
              : google.last_synced_at
                ? new Date(
                    google.last_synced_at
                  ).toLocaleString()
                : "Not recorded"}
          </dd>
        </div>

      </dl>

      <div className="flex flex-wrap gap-2">

        {!platformManaged && !google.connected && google.can_manage && (
          <button
            type="button"
            className={button}
            disabled={disabled}
            onClick={() => void connect()}
          >
            <ExternalLink
              size={15}
              className="mr-2"
            />

            {busy === "connect"
              ? "Connecting…"
              : "Connect Google"}
          </button>
        )}

        <button
          type="button"
          className={field}
          disabled={disabled}
          onClick={() => void refreshConnection()}
        >
          <RefreshCw
            size={14}
            className="mr-2 inline"
          />

          {busy === "refresh"
            ? "Refreshing…"
            : "Refresh connection"}
        </button>

      </div>

      {google.connected && !platformManaged && (
        <div className="space-y-2 text-sm">

          {!matching && (
            <p className="text-slate-700">
              The existing Google connection is shared
              with the business visibility dashboard.
              Select the matching verified hosted property
              there before requesting hosted performance.
            </p>
          )}

          <a
            className="font-medium text-indigo-700 underline"
            href={`/dashboard/visibility-audit?business=${encodeURIComponent(business)}`}
            onClick={(event) => {
              if (locked || busy) {
                event.preventDefault();
              }
            }}
          >
            Manage existing Google connection
          </a>

          <p className="text-xs text-slate-600">
            Changing the selected property can also
            affect existing business visibility reports.
          </p>

        </div>
      )}

      <div className="border-t border-slate-200 pt-4">

        <div className="flex flex-wrap items-end justify-between gap-3">

          <div>
            <h4 className="font-semibold">
              Google search performance
            </h4>

            <p className="mt-1 text-xs text-slate-600">
              {platformManaged
                ? "Google totals filtered to your authorized hosted website."
                : "Property-wide totals returned by Google."}
            </p>
          </div>

          <label className="grid gap-1 text-xs font-medium">
            Reporting period

            <select
              className={field}
              value={days}
              disabled={disabled}
              onChange={(event) => {
                setDays(Number(event.target.value));
                setPerformance(null);
                setNotice("");
              }}
            >
              <option value={7}>Last 7 days</option>
              <option value={28}>Last 28 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </label>

        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">

          <Metric
            label="Clicks"
            value={metrics
              ? metrics.clicks.toLocaleString()
              : "Not measured"}
          />

          <Metric
            label="Impressions"
            value={metrics
              ? metrics.impressions.toLocaleString()
              : "Not measured"}
          />

          <Metric
            label="Average CTR"
            value={metrics
              ? `${(metrics.ctr * 100).toFixed(2)}%`
              : "Not measured"}
          />

          <Metric
            label="Average position"
            value={metrics
              ? metrics.position > 0 ? metrics.position.toFixed(1) : "—"
              : "Not measured"}
          />

        </div>

        {currentPerformance && (
          <p className="mt-3 text-xs text-slate-600">
            Reporting period: {currentPerformance.period_start}
            {" to "}
            {currentPerformance.period_end}
          </p>
        )}

        {!google.can_read_performance && (
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            Hosted performance requires an eligible
            published website, a matching Google property
            and sufficient account permissions.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">

          <button
            type="button"
            className={button}
            disabled={
              disabled
              || !google.can_read_performance
            }
            onClick={() => void loadPerformance()}
          >
            {busy === "performance"
              ? "Retrieving…"
              : "Retrieve performance"}
          </button>

          <button
            type="button"
            className={field}
            disabled={
              disabled
              || !google.can_submit_sitemap
            }
            onClick={() => void submitSitemap()}
          >
            {busy === "sitemap"
              ? "Submitting…"
              : "Submit sitemap"}
          </button>

        </div>

        {!google.can_submit_sitemap && (
          <p className="mt-2 text-xs text-slate-600">
            Sitemap submission also requires Google
            sitemap management permission.
          </p>
        )}

      </div>

    </section>
  );
}
