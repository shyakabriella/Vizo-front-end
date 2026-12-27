"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  Globe,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";

import { api } from "@/lib/api";

import {
  hostedBingConnection,
  hostedBingPerformance,
  hostedBingSitemapResult,
  type HostedBingPerformance,
  type SeoDashboardData,
} from "./seo-dashboard-contract";

import {
  button,
  field,
  Feedback,
} from "./ui";

type BingState =
  SeoDashboardData["providers"]["bing"];

interface Props {
  endpoint: string;
  bing: BingState;
  locked: boolean;
  onRefresh: () => Promise<void>;
}

const stateLabels: Record<BingState["state"], string> = {
  configuration_required: "Not connected",
  domain_not_ready: "Hosting domain not ready",
  reconnect_required: "Property changed — reconnect required",
  verification_required: "Verification required",
  connected: "Connected",
};

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="text-xs font-medium text-slate-600">
        {label}
      </p>

      <p className="mt-2 text-xl font-semibold">
        {value}
      </p>
    </div>
  );
}

export function SeoBing({
  endpoint,
  bing,
  locked,
  onRefresh,
}: Props) {
  const keyInput =
    useRef<HTMLInputElement>(null);

  const operationLock = useRef(false);

  const [busy, setBusy] = useState<
    "connect"
    | "disconnect"
    | "performance"
    | "sitemap"
    | "refresh"
    | null
  >(null);

  const [performance, setPerformance] =
    useState<HostedBingPerformance | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [notice, setNotice] = useState("");

  const [showCredentialForm, setShowCredentialForm] =
    useState(false);

  const disabled = locked || busy !== null;

  const currentPerformance =
    bing.can_read_performance
    && performance?.property === bing.property
      ? performance
      : null;

  const measurements =
    currentPerformance?.measurements ?? [];

  const hasMeasurements =
    currentPerformance?.state === "measured"
    && measurements.length > 0;

  const totals = measurements.reduce(
    (result, row) => ({
      clicks: result.clicks + row.clicks,
      impressions:
        result.impressions + row.impressions,
    }),
    {
      clicks: 0,
      impressions: 0,
    }
  );

  function begin(
    action: NonNullable<typeof busy>
  ): boolean {
    if (
      disabled
      || operationLock.current
    ) return false;

    operationLock.current = true;

    setBusy(action);
    setError(null);
    setNotice("");

    return true;
  }

  function finish() {
    operationLock.current = false;
    setBusy(null);
  }

  async function connect(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      !bing.can_connect
      || !keyInput.current
    ) return;

    const credential = keyInput.current.value;

    if (
      credential.length < 8
      || credential.length > 2048
      || /[\x00-\x20\x7f]/.test(credential)
    ) {
      setError(
        "Enter a valid Bing API key without spaces."
      );
      return;
    }

    if (!begin("connect")) return;

    // Clear the input immediately. Do not place
    // credentials in React state or browser storage.
    keyInput.current.value = "";

    setPerformance(null);

    try {
      const response = await api.post(
        `${endpoint}/bing/connect`,
        {
          api_key: credential,
        }
      );

      const result =
        hostedBingConnection.parse(
          response.data
        );

      if (
        result.state !== "connected"
        || result.property !== bing.property
        || result.connected_property !== bing.property
      ) {
        throw new Error(
          "Unexpected Bing property confirmation."
        );
      }

      setShowCredentialForm(false);

      setNotice(
        "Bing verified the website property and saved the connection."
      );

      try {
        await onRefresh();
      } catch {
        setNotice(
          "Connection saved. Refresh connection status before continuing."
        );
      }

    } catch {
      // Never display raw HTTP errors or request
      // objects that might contain an API credential.
      setError(
        "Bing connection could not be confirmed. " +
        "Check your API key, verified property and account permissions."
      );
    } finally {
      finish();
    }
  }

  async function disconnect() {
    if (
      disabled
      || !bing.can_disconnect
    ) return;

    if (!window.confirm(
      "Remove this website's Bing connection from Vizo?"
    )) return;

    if (!begin("disconnect")) return;

    setPerformance(null);

    try {
      const response = await api.delete(
        `${endpoint}/bing`
      );

      if (
        response.data?.state !==
          "configuration_required"
      ) {
        throw new Error(
          "Unexpected disconnection response."
        );
      }

      setShowCredentialForm(false);

      setNotice(
        "Bing connection removed from Vizo."
      );

      try {
        await onRefresh();
      } catch {
        setNotice(
          "Connection removed. Refresh connection status before continuing."
        );
      }

    } catch {
      setError(
        "Disconnection could not be confirmed. Refresh the connection status."
      );
    } finally {
      finish();
    }
  }

  async function retrievePerformance() {
    if (
      !bing.can_read_performance
      || !begin("performance")
    ) return;

    setPerformance(null);

    try {
      const response = await api.get(
        `${endpoint}/bing/performance`
      );

      const result =
        hostedBingPerformance.parse(
          response.data
        );

      if (
        result.property !== bing.property
      ) {
        throw new Error(
          "Unexpected Bing property."
        );
      }

      setPerformance(result);

      setNotice(
        result.state === "measured"
          ? "Bing performance records retrieved."
          : "Bing returned no measured performance records."
      );

    } catch {
      setError(
        "Bing performance is unavailable. Check your verified property and connection."
      );
    } finally {
      finish();
    }
  }

  async function submitSitemap() {
    if (
      disabled
      || !bing.can_submit_sitemap
    ) return;

    if (!window.confirm(
      "Submit this hosted website sitemap to Bing Webmaster Tools?"
    )) return;

    if (!begin("sitemap")) return;

    try {
      const response = await api.post(
        `${endpoint}/bing/sitemap`
      );

      const result =
        hostedBingSitemapResult.parse(
          response.data
        );

      if (
        result.property !== bing.property
        || result.sitemap !==
          `${bing.property}sitemap.xml`
      ) {
        throw new Error(
          "Unexpected Bing sitemap property."
        );
      }

      if (result.accepted) {
        setNotice(
          "Bing accepted the sitemap submission request. " +
          "This does not confirm page indexing."
        );
      } else {
        setError(
          "Bing did not confirm sitemap submission."
        );
      }

    } catch {
      setError(
        "Bing sitemap submission could not be confirmed."
      );
    } finally {
      finish();
    }
  }

  async function refreshConnection() {
    if (!begin("refresh")) return;

    setPerformance(null);

    try {
      await onRefresh();

      setNotice(
        "Bing connection status refreshed."
      );
    } catch {
      setError(
        "Unable to refresh Bing connection status."
      );
    } finally {
      finish();
    }
  }

  return (
    <section
      data-unsaved={busy === "connect" || undefined}
      className="space-y-5 rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
    >

      <div className="flex flex-wrap items-start gap-3">

        <div className="rounded-lg bg-slate-100 p-3">
          <Globe size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-950">
            Bing Webmaster Tools
          </h3>

          <p className="mt-1 text-sm text-slate-600">
            Connect a verified Bing website property
            and retrieve actual search measurements.
          </p>
        </div>

        <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium">
          {stateLabels[bing.state]}
        </span>

      </div>

      <Feedback error={error} />

      {notice && (
        <p
          role="status"
          className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm"
        >
          {notice}
        </p>
      )}

      <dl className="grid gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">

        <div>
          <dt className="text-slate-600">
            Eligible hosted property
          </dt>

          <dd className="mt-1 break-all font-medium">
            {bing.property
              || "No eligible hosting domain"}
          </dd>
        </div>

        <div>
          <dt className="text-slate-600">
            Connected property
          </dt>

          <dd className="mt-1 break-all font-medium">
            {bing.connected_property
              || "No connection recorded"}
          </dd>
        </div>

        <div>
          <dt className="text-slate-600">
            Ownership verification
          </dt>

          <dd className="mt-1">
            {bing.verified_at
              ? new Date(
                  bing.verified_at
                ).toLocaleString()
              : "Not verified"}
          </dd>
        </div>

        <div>
          <dt className="text-slate-600">
            Last performance retrieval
          </dt>

          <dd className="mt-1">
            {currentPerformance?.retrieved_at
              ? new Date(
                  currentPerformance.retrieved_at
                ).toLocaleString()
              : bing.last_synced_at
                ? new Date(
                    bing.last_synced_at
                  ).toLocaleString()
                : "Not recorded"}
          </dd>
        </div>

      </dl>

      <div className="flex flex-wrap gap-2">

        {bing.can_connect && (
          <button
            type="button"
            className={button}
            disabled={disabled}
            onClick={() => {
              setShowCredentialForm(
                (current) => !current
              );

              setError(null);
              setNotice("");
            }}
          >
            {showCredentialForm
              ? "Cancel"
              : bing.connected
                ? "Reconnect Bing"
                : "Connect Bing"}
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

        {bing.can_disconnect && (
          <button
            type="button"
            className={field}
            disabled={disabled}
            onClick={() => void disconnect()}
          >
            {busy === "disconnect"
              ? "Disconnecting…"
              : "Disconnect Bing"}
          </button>
        )}

      </div>

      {!bing.property && (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Configure an eligible hosting domain before
          connecting Bing Webmaster Tools.
        </p>
      )}

      {showCredentialForm && bing.can_connect && (
        <form
          onSubmit={(event) => void connect(event)}
          className="space-y-3 rounded-lg border border-slate-200 p-4"
        >

          <h4 className="font-semibold">
            Verify and connect your website
          </h4>

          <p className="text-sm text-slate-600">
            Verify the eligible website property
            in Bing Webmaster Tools and obtain your
            API credential.
          </p>

          <a
            href="https://www.bing.com/webmasters/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-indigo-700 underline"
          >
            Open Bing Webmaster Tools
          </a>

          <label className="grid gap-2 text-sm font-medium">
            Bing API credential

            <input
              ref={keyInput}
              type="password"
              className={field}
              required
              minLength={8}
              maxLength={2048}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={disabled}
              placeholder="Enter Bing API key"
            />
          </label>

          <div className="flex items-start gap-2 text-xs text-slate-600">
            <LockKeyhole
              size={16}
              className="shrink-0"
            />

            <span>
              Your credential is sent to the authenticated
              Vizo API and stored encrypted. It is not
              displayed again after saving.
            </span>
          </div>

          <button
            type="submit"
            className={button}
            disabled={disabled}
          >
            {busy === "connect"
              ? "Verifying…"
              : "Verify and connect Bing"}
          </button>

        </form>
      )}

      <div className="space-y-4 border-t border-slate-200 pt-4">

        <div>
          <h4 className="font-semibold">
            Bing search performance
          </h4>

          <p className="mt-1 text-xs text-slate-600">
            Totals are calculated from the measurement
            records returned by Bing, not an assumed
            reporting period.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">

          <Metric
            label="Clicks in returned records"
            value={hasMeasurements
              ? totals.clicks.toLocaleString()
              : "Not measured"}
          />

          <Metric
            label="Impressions in returned records"
            value={hasMeasurements
              ? totals.impressions.toLocaleString()
              : "Not measured"}
          />

        </div>

        {hasMeasurements && (
          <div className="space-y-2">

            <p className="text-sm text-slate-600">
              {measurements.length} measurement records
              returned by Bing.
            </p>

            <div className="max-h-96 overflow-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[360px] text-left text-sm">

                <thead className="sticky top-0 bg-slate-50">
                  <tr>
                    <th className="p-3">Provider date</th>
                    <th className="p-3">Clicks</th>
                    <th className="p-3">Impressions</th>
                  </tr>
                </thead>

                <tbody>
                  {measurements.map((row, index) => (
                    <tr
                      key={`${row.provider_date}-${index}`}
                      className="border-t border-slate-200"
                    >
                      <td className="break-all p-3">
                        {row.provider_date}
                      </td>

                      <td className="p-3">
                        {row.clicks.toLocaleString()}
                      </td>

                      <td className="p-3">
                        {row.impressions.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

          </div>
        )}

        {!bing.can_read_performance && (
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            Performance retrieval requires an eligible
            published website and matching verified
            Bing connection.
          </p>
        )}

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            className={button}
            disabled={
              disabled
              || !bing.can_read_performance
            }
            onClick={() => void retrievePerformance()}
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
              || !bing.can_submit_sitemap
            }
            onClick={() => void submitSitemap()}
          >
            {busy === "sitemap"
              ? "Submitting…"
              : "Submit sitemap"}
          </button>

        </div>

        <p className="text-xs text-slate-600">
          Search engine indexing and ranking are not
          guaranteed by a verified connection or
          accepted sitemap submission.
        </p>

      </div>

    </section>
  );
}
