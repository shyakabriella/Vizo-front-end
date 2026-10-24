"use client";

import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  Globe2,
  LoaderCircle,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  getBusinessAuthority,
  getBusinessAuthorityError,
  getBusinessExternalAuthority,
  getCitationDiscoveryStatus,
  queueCitationDiscovery,
} from "@/services/business-authority.service";
import type {
  BusinessAuthority,
  BusinessExternalAuthority,
  CitationDiscoveryStatus,
  CitationProviderStatus,
} from "@/types/business-authority";

interface BusinessAuthorityCardProps {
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
    case "gemini_google_search":
      return "Gemini Google Search";

    case "openai_web_search":
      return "OpenAI Web Search";

    default:
      return provider
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
  }
}

function authorityStatusLabel(status: string): string {
  switch (status) {
    case "strong":
      return "Strong";

    case "good":
      return "Good";

    case "developing":
      return "Developing";

    case "early":
      return "Early";

    case "weak":
      return "Needs growth";

    case "needs_work":
      return "Needs work";

    default:
      return status.replaceAll("_", " ");
  }
}

function citationStatusLabel(status: string | null): string {
  if (!status) {
    return "Not found";
  }

  switch (status) {
    case "verified":
      return "Verified";

    case "needs_review":
      return "Needs review";

    case "discovered":
      return "Discovered";

    case "claimed":
      return "Claimed";

    case "invalid":
      return "Invalid";

    default:
      return status.replaceAll("_", " ");
  }
}

function providerStatusLabel(provider: CitationProviderStatus): string {
  if (!provider.configured) {
    return "Not configured";
  }

  if (provider.usable) {
    return "Ready";
  }

  if (provider.health.status === "cooldown") {
    return "Quota cooldown";
  }

  if (!provider.healthy) {
    return "Unavailable";
  }

  return "Waiting";
}

function providerStatusClasses(provider: CitationProviderStatus): string {
  if (provider.usable) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (!provider.configured) {
    return "bg-slate-100 text-slate-600";
  }

  if (provider.health.status === "cooldown") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-red-50 text-red-700";
}

function ScoreCard({
  title,
  description,
  score,
  maxScore,
  grade,
  status,
  kind,
}: {
  title: string;
  description: string;
  score: number;
  maxScore: number;
  grade: string;
  status: string;
  kind: "readiness" | "external";
}) {
  const percentage =
    maxScore > 0 ? Math.min(100, Math.round((score / maxScore) * 100)) : 0;

  const accent =
    kind === "readiness"
      ? "bg-blue-50 text-blue-700"
      : "bg-violet-50 text-violet-700";

  const progress = kind === "readiness" ? "bg-blue-600" : "bg-violet-600";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-black text-slate-950">{title}</p>

          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${accent}`}
        >
          Grade {grade}
        </span>
      </div>

      <div className="mt-5 flex items-end gap-2">
        <span className="text-4xl font-black tracking-tight text-slate-950">
          {score}
        </span>

        <span className="pb-1 text-sm font-bold text-slate-400">
          / {maxScore}
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${progress}`}
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>

      <p className="mt-3 text-sm font-bold text-slate-600">
        {authorityStatusLabel(status)}
      </p>
    </div>
  );
}

export function BusinessAuthorityCard({
  businessId,
}: BusinessAuthorityCardProps) {
  const [readiness, setReadiness] = useState<BusinessAuthority | null>(null);

  const [external, setExternal] = useState<BusinessExternalAuthority | null>(
    null,
  );

  const [discovery, setDiscovery] = useState<CitationDiscoveryStatus | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [discovering, setDiscovering] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(
    async (refresh = false) => {
      try {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const [readinessResult, externalResult, discoveryResult] =
          await Promise.all([
            getBusinessAuthority(businessId),
            getBusinessExternalAuthority(businessId),
            getCitationDiscoveryStatus(businessId),
          ]);

        setReadiness(readinessResult);
        setExternal(externalResult);
        setDiscovery(discoveryResult);
      } catch (requestError) {
        setError(
          getBusinessAuthorityError(
            requestError,
            "Unable to load business authority information.",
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

  const providers = useMemo(
    () => Object.entries(discovery?.provider_status.providers ?? {}),
    [discovery],
  );

  const activeProvider = discovery?.provider_status.active_provider ?? null;

  async function discoverExternalMentions() {
    if (!activeProvider) {
      return;
    }

    try {
      setDiscovering(true);
      setError("");
      setNotice("");

      const result = await queueCitationDiscovery(businessId);

      setNotice(result.message);

      window.setTimeout(() => {
        void load(true);
      }, 1500);
    } catch (requestError) {
      setError(
        getBusinessAuthorityError(
          requestError,
          "External citation discovery could not be started.",
        ),
      );
    } finally {
      setDiscovering(false);
    }
  }

  if (loading) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Loading business authority...
        </div>
      </section>
    );
  }

  if (!readiness || !external || !discovery) {
    return (
      <section className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-6">
        <p className="font-black text-red-900">
          Business authority unavailable
        </p>

        <p className="mt-2 text-sm leading-6 text-red-700">
          {error || "Please try again."}
        </p>

        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-black text-white"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </section>
    );
  }

  const googleProfile = external.summary.google_business_profile;

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-600">
              <ShieldCheck size={22} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-950">
                  Business Authority
                </h2>

                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700">
                  External discovery readiness
                </span>
              </div>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                Measures how prepared your business is inside Vizo and how much
                verified external web evidence currently supports its identity.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void load(true)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-black text-slate-700 transition hover:border-violet-300 hover:text-violet-700 disabled:opacity-50"
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} size={16} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            {notice}
          </div>
        )}
      </div>

      <div className="p-5 sm:p-7">
        <div className="grid gap-4 lg:grid-cols-2">
          <ScoreCard
            title="Vizo readiness"
            description="Profile completeness, website connection, services, search tracking and other Vizo setup signals."
            score={readiness.score}
            maxScore={readiness.max_score}
            grade={readiness.grade}
            status={readiness.status}
            kind="readiness"
          />

          <ScoreCard
            title="External authority"
            description="Verified public listings, official profiles, citation diversity and business identity consistency."
            score={external.score}
            maxScore={external.max_score}
            grade={external.grade}
            status={external.status}
            kind="external"
          />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <Building2 size={19} />
              </div>

              <div>
                <p className="font-black text-slate-950">
                  Google Business Profile
                </p>

                <p className="text-xs font-semibold text-slate-400">
                  External business identity
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <AuthorityRow
                label="Profile found"
                value={googleProfile.found ? "Yes" : "No"}
                positive={googleProfile.found}
              />

              <AuthorityRow
                label="Status"
                value={citationStatusLabel(googleProfile.status)}
                positive={googleProfile.status === "verified"}
              />

              <AuthorityRow
                label="Official"
                value={googleProfile.official ? "Confirmed" : "Not confirmed"}
                positive={googleProfile.official}
              />

              <AuthorityRow
                label="NAP consistency"
                value={
                  googleProfile.nap_score === null
                    ? "Not verified"
                    : `${googleProfile.nap_score}%`
                }
                positive={
                  googleProfile.nap_score !== null &&
                  googleProfile.nap_score >= 90
                }
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <BadgeCheck size={19} />
              </div>

              <div>
                <p className="font-black text-slate-950">Citation evidence</p>

                <p className="text-xs font-semibold text-slate-400">
                  Public-web references
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Metric
                label="Found"
                value={String(external.summary.total_citations)}
              />

              <Metric
                label="Verified"
                value={String(external.summary.verified_citations)}
              />

              <Metric
                label="Official"
                value={String(external.summary.official_citations)}
              />

              <Metric
                label="Source types"
                value={String(external.summary.source_categories)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
                <SearchCheck size={19} />
              </div>

              <div>
                <p className="font-black text-slate-950">Citation discovery</p>

                <p className="text-xs font-semibold text-slate-400">
                  Search provider status
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {providers.map(([providerName, provider]) => (
                <div
                  key={providerName}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-slate-800">
                      {providerLabel(providerName)}
                    </p>

                    {provider.health.cooldown_until &&
                      provider.health.status === "cooldown" && (
                        <p className="mt-1 text-xs font-semibold text-slate-400">
                          Retry after{" "}
                          {formatDate(provider.health.cooldown_until)}
                        </p>
                      )}
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-black ${providerStatusClasses(
                      provider,
                    )}`}
                  >
                    {providerStatusLabel(provider)}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={!activeProvider || discovering}
              onClick={() => void discoverExternalMentions()}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {discovering ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <Globe2 size={17} />
              )}

              {discovering
                ? "Starting discovery..."
                : "Discover external mentions"}
            </button>

            {!activeProvider && (
              <p className="mt-3 text-xs leading-5 text-amber-700">
                Discovery is paused because no configured search provider is
                currently usable.
              </p>
            )}
          </div>
        </div>

        {external.next_actions.length > 0 && (
          <div className="mt-6">
            <h3 className="font-black text-slate-950">
              Recommended authority actions
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              These actions can strengthen the public evidence around this
              business.
            </p>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {external.next_actions.slice(0, 4).map((action) => (
                <div
                  key={action.key}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex gap-3">
                    <CircleAlert
                      className="mt-0.5 shrink-0 text-amber-500"
                      size={18}
                    />

                    <div>
                      <p className="font-black text-slate-900">
                        {action.title}
                      </p>

                      {action.action && (
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                          {action.action}
                        </p>
                      )}

                      {typeof action.remaining_points === "number" && (
                        <p className="mt-2 text-xs font-black text-violet-600">
                          Up to {action.remaining_points} points remaining
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {external.citations.length > 0 && (
          <div className="mt-7">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-black text-slate-950">
                  External citations
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Public external sources currently recorded for this business.
                </p>
              </div>

              <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700">
                {external.citations.length} citations
              </span>
            </div>

            <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {external.citations.slice(0, 8).map((citation) => (
                <div
                  key={citation.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-black text-slate-900">
                        {citation.platform}
                      </p>

                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                        {citationStatusLabel(citation.status)}
                      </span>

                      {citation.official && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-black text-emerald-700">
                          <CheckCircle2 size={12} />
                          Official
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      {citation.category.replaceAll("_", " ")}
                      {citation.nap_score !== null
                        ? ` · NAP ${citation.nap_score}%`
                        : ""}
                    </p>
                  </div>

                  <a
                    href={citation.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-2 text-sm font-black text-blue-600 hover:text-blue-700"
                  >
                    Open source
                    <ExternalLink size={14} />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-4">
          <div className="flex gap-3">
            <CircleAlert className="mt-0.5 shrink-0 text-blue-600" size={18} />

            <p className="text-sm leading-6 text-blue-800">
              Authority scores measure Vizo readiness and recorded public-web
              evidence. They are not Google rankings, customer ratings, or a
              guarantee that Google, Gemini, or another AI system will recommend
              the business.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function AuthorityRow({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">{label}</span>

      <span
        className={`font-black ${
          positive ? "text-emerald-700" : "text-slate-700"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xl font-black text-slate-950">{value}</p>

      <p className="mt-1 text-xs font-bold text-slate-500">{label}</p>
    </div>
  );
}
