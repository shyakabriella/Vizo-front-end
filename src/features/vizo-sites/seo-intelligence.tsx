"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Bot,
  Database,
  Globe,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

import type {
  VisibilityEvidence,
  VisibilityProvider,
  CompetitorEvidence,
  CitationEvidence,
} from "./seo-intelligence-contract";

import {
  button,
  field,
  Feedback,
} from "./ui";

interface Props {
  business: string;
  visibility?: VisibilityEvidence;
  competitors?: CompetitorEvidence;
  citations?: CitationEvidence;
  locked: boolean;
  onRefresh: () => Promise<void>;
}

const modeLabels = {
  native: "Native AI knowledge",
  ai_web_search: "Search-enabled AI",
  search_discovery: "Search discovery",
};

const classificationLabels = {
  vizo_publication: "Vizo platform publications",
  first_party_website: "First-party websites",
  business_profile: "Business profiles",
  external_reference_candidate: "External reference candidates",
  unclassified: "Unclassified sources",
};

type Classification =
  keyof typeof classificationLabels;

function number(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "Not measured"
    : value.toLocaleString();
}

function percent(value: number | null): string {
  return value === null
    ? "Not measured"
    : `${value.toLocaleString(undefined, {
        maximumFractionDigits: 1,
      })}%`;
}

function date(value: string | null): string {
  return value
    ? new Date(value).toLocaleString()
    : "Not recorded";
}

function status(value: string): string {
  return value.replaceAll("_", " ");
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 p-4">

      <p className="text-xs font-medium text-slate-600">
        {label}
      </p>

      <p className="mt-2 break-words text-xl font-semibold text-slate-950">
        {value}
      </p>

      {note && (
        <p className="mt-1 text-xs text-slate-500">
          {note}
        </p>
      )}

    </div>
  );
}

function MeasurementBar({
  label,
  value,
  note,
  muted = false,
}: {
  label: string;
  value: number | null;
  note?: string;
  muted?: boolean;
}) {
  return (
    <div className="space-y-2">

      <div className="flex items-center justify-between gap-3 text-sm">

        <span>{label}</span>

        <strong className="text-right">
          {percent(value)}
        </strong>

      </div>

      {value !== null && (
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          className="h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className={`h-full rounded-full ${
              muted
                ? "bg-slate-500"
                : "bg-indigo-600"
            }`}
            style={{ width: `${value}%` }}
          />
        </div>
      )}

      {note && (
        <p className="text-xs text-slate-500">
          {note}
        </p>
      )}

    </div>
  );
}

function ProviderCard({
  item,
}: {
  item: VisibilityProvider;
}) {
  const measured = item.measurement_available;

  return (
    <article className="space-y-4 rounded-lg border border-slate-200 p-4">

      <div className="flex flex-wrap items-start gap-3">

        <div className="min-w-0 flex-1">

          <h4 className="font-semibold">
            {item.label}
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            {modeLabels[item.mode]}
          </p>

        </div>

        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs capitalize">
          {status(item.status)}
        </span>

      </div>

      {item.quota_limited && (
        <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-900">
          Provider quota or rate limits affected this run.
        </p>
      )}

      {!measured && (
        <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">
          No final visibility measurements are available
          from the latest recorded run.
        </p>
      )}

      <MeasurementBar
        label={
          item.mode === "search_discovery"
            ? "Business discovery rate"
            : "Business mention rate"
        }
        value={item.mention_rate_percent}
        note={
          item.mentioned_queries !== null
          && item.successful_checks !== null
            ? `${item.mentioned_queries} of ${item.successful_checks} successful checks`
            : undefined
        }
      />

      <MeasurementBar
        label="Recorded website citation rate"
        value={item.citation_rate_percent}
        note={
          item.cited_queries !== null
          && item.successful_checks !== null
            ? `${item.cited_queries} of ${item.successful_checks} successful checks`
            : undefined
        }
      />

      <MeasurementBar
        label="Measurement coverage"
        value={item.coverage_percent}
        muted
        note="Successful checks divided by requested queries."
      />

      <dl className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-sm">

        <div>
          <dt className="text-xs text-slate-500">
            Requested queries
          </dt>

          <dd className="mt-1 font-medium">
            {number(item.requested_queries)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">
            Successful checks
          </dt>

          <dd className="mt-1 font-medium">
            {number(item.successful_checks)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">
            Failed checks
          </dt>

          <dd className="mt-1 font-medium">
            {number(item.failed_checks)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">
            Recorded Vizo score
          </dt>

          <dd className="mt-1 font-medium">
            {item.recorded_score === null
              ? "Not measured"
              : `${item.recorded_score}/100`}
          </dd>
        </div>

      </dl>

      <p className="text-xs text-slate-500">
        Completed: {date(item.completed_at)}
      </p>

      {item.run_id && (
        <p className="break-all text-xs text-slate-500">
          Evidence reference: {item.run_id}
        </p>
      )}

    </article>
  );
}

export function SeoIntelligence({
  business,
  visibility,
  competitors,
  citations,
  locked,
  onRefresh,
}: Props) {
  const operationLock = useRef(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [notice, setNotice] =
    useState("");

  const [selectedProvider, setSelectedProvider] =
    useState("");

  const [classification, setClassification] =
    useState<Classification | "all">("all");

  const [verification, setVerification] =
    useState<"all" | "verified" | "unverified">(
      "all"
    );

  const [search, setSearch] =
    useState("");

  const [showAllCitations, setShowAllCitations] =
    useState(false);

  const selected =
    competitors?.providers.find(
      (item) =>
        item.provider === selectedProvider
    )
    ?? competitors?.providers.find(
      (item) =>
        item.state === "candidates_observed"
    )
    ?? competitors?.providers[0];

  const matchingVisibility =
    visibility?.providers.find(
      (item) =>
        item.provider === selected?.provider
    );

  const sameRun =
    selected?.run_id !== null
    && selected?.run_id !== undefined
    && selected.run_id === matchingVisibility?.run_id;

  const filteredCitations =
    (citations?.items ?? []).filter((item) => {
      if (
        classification !== "all"
        && item.classification !== classification
      ) {
        return false;
      }

      if (
        verification === "verified"
        && !item.verification_recorded
      ) {
        return false;
      }

      if (
        verification === "unverified"
        && item.verification_recorded
      ) {
        return false;
      }

      const searchable = [
        item.platform,
        item.hostname,
        item.source_category,
        classificationLabels[item.classification],
      ].filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(
        search.trim().toLowerCase()
      );
    });

  const displayedCitations =
    showAllCitations
      ? filteredCitations
      : filteredCitations.slice(0, 10);

  async function refresh() {
    if (
      locked
      || refreshing
      || operationLock.current
    ) return;

    operationLock.current = true;

    setRefreshing(true);
    setError(null);
    setNotice("");

    try {
      await onRefresh();

      setNotice(
        "Stored intelligence evidence refreshed. No new provider checks were requested."
      );
    } catch {
      setError(
        "Unable to refresh intelligence evidence."
      );
    } finally {
      operationLock.current = false;
      setRefreshing(false);
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex items-start gap-3">

          <div className="rounded-lg bg-slate-100 p-3">
            <Bot size={22} />
          </div>

          <div className="min-w-0 flex-1">

            <h3 className="text-lg font-semibold">
              Business visibility intelligence
            </h3>

            <p className="mt-1 text-sm text-slate-600">
              Explore recorded provider measurements,
              competitor candidates and citation evidence.
            </p>

          </div>

        </div>

        <button
          type="button"
          className={field}
          disabled={locked || refreshing}
          onClick={() => void refresh()}
        >
          <RefreshCw
            size={15}
            className="mr-2 inline"
          />

          {refreshing
            ? "Refreshing…"
            : "Refresh evidence"}
        </button>

      </div>

      <Feedback error={error} />

      {notice && (
        <p
          role="status"
          className="rounded-md bg-slate-50 p-3 text-sm"
        >
          {notice}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        <Metric
          label="Measured providers"
          value={visibility
            ? `${visibility.providers_measured}/${visibility.providers_supported}`
            : "Unavailable"}
          note="Latest recorded runs"
        />

        <Metric
          label="Recorded citations"
          value={citations
            ? number(citations.total_records)
            : "Unavailable"}
        />

        <Metric
          label="Recorded verifications"
          value={citations
            ? number(citations.verified_records)
            : "Unavailable"}
        />

        <Metric
          label="Independent authority"
          value="Not established"
          note="Independent source ownership not confirmed"
        />

      </div>

      <section className="space-y-4">

        <div className="flex items-center gap-2">

          <Bot size={18} />

          <h3 className="font-semibold">
            Provider measurements
          </h3>

        </div>

        <p className="text-sm text-slate-600">
          Each provider uses a different measurement
          method. Rates are not combined into a single
          AI visibility percentage.
        </p>

        {visibility
          ? (
            <div className="grid gap-3 xl:grid-cols-2">
              {visibility.providers.map((item) => (
                <ProviderCard
                  key={item.provider}
                  item={item}
                />
              ))}
            </div>
          )
          : (
            <p className="rounded-lg bg-slate-50 p-4 text-sm">
              Detailed provider evidence is unavailable.
            </p>
          )}

        <p className="text-xs text-slate-600">
          Recorded website citation metrics may refer
          to previously configured business websites.
          Hosted website attribution is not confirmed.
        </p>

      </section>

      <section className="space-y-4 border-t border-slate-200 pt-5">

        <div className="flex items-center gap-2">

          <Users size={18} />

          <h3 className="font-semibold">
            Competitor observations
          </h3>

        </div>

        <p className="text-sm text-slate-600">
          These are candidate names extracted from stored
          provider responses, not independently verified
          competitor identities or market rankings.
        </p>

        {competitors && selected ? (
          <>

            <label className="grid max-w-lg gap-2 text-sm font-medium">

              Select measurement provider

              <select
                className={field}
                value={selected.provider}
                onChange={(event) =>
                  setSelectedProvider(
                    event.target.value
                  )
                }
              >
                {competitors.providers.map((item) => (
                  <option
                    key={item.provider}
                    value={item.provider}
                  >
                    {item.label}
                  </option>
                ))}
              </select>

            </label>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

              <Metric
                label="Sampled checks"
                value={
                  selected.state === "not_measured"
                    ? "Not measured"
                    : number(selected.sampled_checks)
                }
              />

              <Metric
                label="Candidate names"
                value={number(
                  selected.candidate_count
                )}
              />

              <Metric
                label="Checks with candidates"
                value={number(
                  selected.checks_with_candidates
                )}
              />

              <Metric
                label="Your business mentioned"
                value={number(
                  selected.business_mentioned_checks
                )}
                note="Within the same stored sample"
              />

            </div>

            <p className="text-xs text-slate-500">
              Completed: {date(selected.completed_at)}
              {selected.run_id
                ? ` · ${selected.run_id}`
                : ""}
            </p>

            {selected.sample_truncated && (
              <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
                This sample includes {selected.sampled_checks}
                {" "}of {number(selected.stored_checks)}
                {" "}stored checks.
              </p>
            )}

            {selected.candidates_truncated && (
              <p className="text-sm text-slate-600">
                Showing {selected.candidates.length}
                {" "}of {selected.candidate_count}
                {" "}recorded candidate names.
              </p>
            )}

            {!sameRun && selected.run_id && (
              <p className="rounded-md bg-slate-50 p-3 text-sm">
                Provider and competitor evidence refer to
                different recorded runs. Refresh before
                comparing these measurements.
              </p>
            )}

            {selected.state === "not_measured" && (
              <p className="rounded-lg bg-slate-50 p-4 text-sm">
                No eligible competitor observations are
                available from this provider.
              </p>
            )}

            {selected.state === "no_candidates_recorded" && (
              <p className="rounded-lg bg-slate-50 p-4 text-sm">
                No candidate names were recorded in this
                sample. This does not establish that the
                business has no competitors.
              </p>
            )}

            {selected.state === "candidates_observed" && (
              <div className="space-y-4 rounded-lg border border-slate-200 p-4">

                <MeasurementBar
                  label="Your business"
                  value={
                    selected.business_mentioned_checks !== null
                    && selected.sampled_checks > 0
                      ? Math.round(
                          selected.business_mentioned_checks
                            * 1000
                            / selected.sampled_checks
                        ) / 10
                      : null
                  }
                  note={
                    `${number(selected.business_mentioned_checks)} of ${selected.sampled_checks} sampled checks`
                  }
                />

                <div className="space-y-4 border-t border-slate-200 pt-4">

                  {selected.candidates.map((item, index) => (
                    <div
                      key={`${item.name}-${index}`}
                      className="space-y-2"
                    >

                      <MeasurementBar
                        label={item.name}
                        value={item.observation_rate_percent}
                        muted
                        note={
                          `${item.observed_checks} of ${selected.sampled_checks} sampled checks`
                        }
                      />

                      <p className="text-xs text-slate-500">

                        Alongside your business:
                        {" "}{item.alongside_business_checks}

                        {" · "}

                        Without your business:
                        {" "}{item.without_business_mention_checks}

                      </p>

                    </div>
                  ))}

                </div>

                <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">
                  Multiple candidates may appear in one
                  response. These observation percentages
                  are not market shares.
                </p>

              </div>
            )}

          </>
        ) : (
          <p className="rounded-lg bg-slate-50 p-4 text-sm">
            Competitor evidence is unavailable.
          </p>
        )}

      </section>

      <section className="space-y-4 border-t border-slate-200 pt-5">

        <div className="flex items-center gap-2">

          <Globe size={18} />

          <h3 className="font-semibold">
            Citation intelligence
          </h3>

        </div>

        <p className="text-sm text-slate-600">
          Recorded verification is different from
          independent source ownership or endorsement.
        </p>

        {citations ? (
          <>

            <div className="grid grid-cols-2 gap-3">

              <Metric
                label="Unverified records"
                value={number(
                  citations.unverified_records
                )}
              />

              <Metric
                label="Excluded invalid records"
                value={number(
                  citations.excluded_invalid_records
                )}
              />

            </div>

            <div className="space-y-4 rounded-lg border border-slate-200 p-4">

              {(Object.keys(
                classificationLabels
              ) as Classification[]).map((key) => {
                const item =
                  citations.classifications[key];

                return (
                  <div key={key} className="space-y-2">

                    <div className="flex items-center justify-between gap-3 text-sm">

                      <span>
                        {classificationLabels[key]}
                      </span>

                      <strong>
                        {item.recorded}
                      </strong>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">

                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{
                          width: `${
                            citations.total_records > 0
                              ? item.recorded
                                * 100
                                / citations.total_records
                              : 0
                          }%`,
                        }}
                      />

                    </div>

                    <p className="text-xs text-slate-500">
                      {item.verified} recorded verifications
                    </p>

                  </div>
                );
              })}

            </div>

            <div className="grid gap-3 md:grid-cols-3">

              <label className="grid gap-1 text-sm">

                Search recorded sources

                <input
                  type="search"
                  className={field}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setShowAllCitations(false);
                  }}
                  placeholder="Platform or domain"
                />

              </label>

              <label className="grid gap-1 text-sm">

                Source classification

                <select
                  className={field}
                  value={classification}
                  onChange={(event) => {
                    setClassification(
                      event.target.value as
                        Classification | "all"
                    );

                    setShowAllCitations(false);
                  }}
                >
                  <option value="all">
                    All classifications
                  </option>

                  {Object.entries(
                    classificationLabels
                  ).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>

              </label>

              <label className="grid gap-1 text-sm">

                Verification status

                <select
                  className={field}
                  value={verification}
                  onChange={(event) => {
                    setVerification(
                      event.target.value as
                        typeof verification
                    );

                    setShowAllCitations(false);
                  }}
                >
                  <option value="all">
                    All records
                  </option>

                  <option value="verified">
                    Recorded verification
                  </option>

                  <option value="unverified">
                    Unverified
                  </option>
                </select>

              </label>

            </div>

            {citations.records_truncated && (
              <p className="rounded-md bg-slate-50 p-3 text-sm">
                The source inventory includes
                {" "}{citations.displayed_records}
                {" "}of {citations.total_records}
                {" "}recorded citations. Filters apply
                only to the returned inventory.
              </p>
            )}

            {displayedCitations.length > 0 ? (
              <div className="overflow-auto rounded-lg border border-slate-200">

                <table className="w-full min-w-[760px] text-left text-sm">

                  <thead className="bg-slate-50">
                    <tr>
                      <th className="p-3">Source</th>
                      <th className="p-3">Classification</th>
                      <th className="p-3">Verification</th>
                      <th className="p-3">NAP score</th>
                      <th className="p-3">Verified date</th>
                    </tr>
                  </thead>

                  <tbody>

                    {displayedCitations.map((item) => (
                      <tr
                        key={item.public_id}
                        className="border-t border-slate-200"
                      >

                        <td className="max-w-[220px] p-3">

                          <p className="break-words font-medium">
                            {item.platform
                              || "Recorded source"}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            {item.hostname
                              || "Unclassified host"}
                          </p>

                        </td>

                        <td className="p-3">
                          {classificationLabels[
                            item.classification
                          ]}
                        </td>

                        <td className="p-3">

                          <p>
                            {item.verification_recorded
                              ? "Recorded"
                              : "Not verified"}
                          </p>

                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {status(item.status)}
                          </p>

                        </td>

                        <td className="p-3">

                          {item.nap_score === null
                            ? "Not measured"
                            : `${item.nap_score}/100`}

                        </td>

                        <td className="p-3">
                          {date(item.verified_at)}
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>
            ) : (
              <p className="rounded-lg bg-slate-50 p-4 text-sm">
                {citations.total_records === 0
                  ? "No citation records are available."
                  : "No returned citation records match these filters."}
              </p>
            )}

            {filteredCitations.length > 10 && (
              <button
                type="button"
                className={field}
                onClick={() =>
                  setShowAllCitations(
                    (current) => !current
                  )
                }
              >
                {showAllCitations
                  ? "Show fewer records"
                  : `Show all ${filteredCitations.length} matching records`}
              </button>
            )}

          </>
        ) : (
          <p className="rounded-lg bg-slate-50 p-4 text-sm">
            Citation evidence is unavailable.
          </p>
        )}

      </section>

      <section className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">

        <div className="flex items-center gap-2">

          <ShieldCheck size={18} />

          <h3 className="font-semibold">
            Evidence transparency
          </h3>

        </div>

        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">

          <li>
            Consumer AI application recommendations
            have not been independently verified.
          </li>

          <li>
            Hosted website attribution has not
            been established.
          </li>

          <li>
            Competitor candidate identities are
            unverified.
          </li>

          <li>
            Vizo publications and first-party
            profiles are not independent authority.
          </li>

          <li>
            Search visibility and ranking are not
            guaranteed by these measurements.
          </li>

        </ul>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">

          <Database size={16} />

          <p className="text-xs text-slate-500">
            Source: existing Vizo provider runs,
            stored checks and citation records.
          </p>

        </div>

      </section>

      <a
        href={`/dashboard/visibility-audit?business=${encodeURIComponent(business)}`}
        className={`${button} inline-flex ${
          locked
            ? "pointer-events-none opacity-50"
            : ""
        }`}
        aria-disabled={locked}
        tabIndex={locked ? -1 : undefined}
        onClick={(event) => {
          if (locked) event.preventDefault();
        }}
      >
        Open full visibility workspace
      </a>

    </div>
  );
}
