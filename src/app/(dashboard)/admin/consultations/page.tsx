"use client";

import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  Globe2,
  History,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getApiErrorMessage } from "@/lib/api";
import {
  downloadAdminWebsiteAuditPdf,
  getAdminWebsiteAuditReport,
  getAdminWebsiteAudits,
  runAdminWebsiteConsultation,
} from "@/services/admin-website-consultation.service";
import {
  downloadAdminBusinessPresencePdf,
  getAdminBusinessPresenceAuditReport,
  getAdminBusinessPresenceAudits,
  normalizeBusinessPresenceReport,
  runAdminBusinessPresenceConsultation,
} from "@/services/admin-business-presence-consultation.service";
import type {
  WebsiteAuditFinding,
  WebsiteAuditHistoryItem,
  WebsiteAuditPlanAction,
  WebsiteConsultationReport,
} from "@/types/admin-website-consultation";
import type {
  BusinessPresenceConsultationInput,
  BusinessPresenceHistoryItem,
} from "@/types/admin-business-presence-consultation";

const categoryLabels: Record<string, string> = {
  website_health: "Website health",
  ai_readability: "AI readability",
  discoverability: "Discoverability",
  conversion_readiness: "Conversion readiness",
  trust_and_content: "Trust & content",
};

type ConsultationMode =
  | "website"
  | "presence";

type SelectedSource =
  | "website"
  | "presence"
  | null;

type ConsultationHistoryItem = {
  public_id: string;
  domain: string;
  overall_score: number;
  consultation_status: string;
  scanned_at?: string | null;
  kind: Exclude<
    SelectedSource,
    null
  >;
};

const emptyPresenceForm:
  BusinessPresenceConsultationInput = {
    business_name: "",
    category: "",
    city: "Kigali",
    country: "Rwanda",

    phone: "",
    whatsapp: "",
    email: "",
    description: "",

    services: [],

    facebook_url: "",
    instagram_url: "",
    tiktok_url: "",
    linkedin_url: "",
    youtube_url: "",

    google_maps_url: "",
    google_business_url: "",
  };

function dateTime(
  value?: string | null,
): string {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function categoryLabel(
  value: string,
): string {
  return (
    categoryLabels[value] ??
    value
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) =>
        letter.toUpperCase(),
      )
  );
}

function scoreTone(
  value: number,
): {
  text: string;
  bar: string;
  soft: string;
} {
  if (value >= 80) {
    return {
      text: "text-emerald-700",
      bar: "bg-emerald-500",
      soft: "bg-emerald-50",
    };
  }

  if (value >= 60) {
    return {
      text: "text-blue-700",
      bar: "bg-blue-500",
      soft: "bg-blue-50",
    };
  }

  if (value >= 40) {
    return {
      text: "text-amber-700",
      bar: "bg-amber-500",
      soft: "bg-amber-50",
    };
  }

  return {
    text: "text-rose-700",
    bar: "bg-rose-500",
    soft: "bg-rose-50",
  };
}

function priorityTone(
  value?: string,
): string {
  switch (
    value?.toLowerCase()
  ) {
    case "high":
      return "bg-rose-50 text-rose-700 border-rose-100";

    case "medium":
      return "bg-amber-50 text-amber-700 border-amber-100";

    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

function findingTitle(
  finding: WebsiteAuditFinding,
): string {
  return (
    finding.title ??
    finding.label ??
    finding.key?.replaceAll(
      "_",
      " ",
    ) ??
    "Website finding"
  );
}

function FindingRow({
  finding,
  positive = false,
}: {
  finding: WebsiteAuditFinding;
  positive?: boolean;
}) {
  return (
    <div className="flex gap-3 border-b border-slate-100 py-3 last:border-b-0">
      <div
        className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-md ${
          positive
            ? "bg-emerald-50 text-emerald-600"
            : "bg-rose-50 text-rose-600"
        }`}
      >
        {positive ? (
          <CheckCircle2 className="size-4" />
        ) : (
          <XCircle className="size-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[13px] font-semibold text-slate-800">
            {findingTitle(
              finding,
            )}
          </p>

          {!positive &&
          finding.priority ? (
            <span
              className={`rounded-md border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${priorityTone(
                finding.priority,
              )}`}
            >
              {finding.priority}
            </span>
          ) : null}
        </div>

        {finding.description ||
        finding.message ? (
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            {finding.description ??
              finding.message}
          </p>
        ) : null}

        {!positive &&
        finding.recommendation ? (
          <p className="mt-1.5 text-[11px] leading-5 text-slate-600">
            <span className="font-semibold text-slate-700">
              Recommended:
            </span>{" "}
            {
              finding.recommendation
            }
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ActionColumn({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions: WebsiteAuditPlanAction[];
}) {
  return (
    <section className="rounded-xl border border-[#e2e5ed] bg-white">
      <div className="border-b border-slate-100 px-4 py-3">
        <p className="text-[13px] font-semibold text-slate-900">
          {title}
        </p>

        <p className="mt-0.5 text-[10px] text-slate-400">
          {subtitle}
        </p>
      </div>

      <div className="p-4">
        {actions.length ===
        0 ? (
          <p className="py-5 text-center text-[11px] text-slate-400">
            No actions available.
          </p>
        ) : (
          <div className="space-y-4">
            {actions.map(
              (
                action,
                index,
              ) => (
                <div
                  key={`${action.title}-${index}`}
                  className="flex gap-3"
                >
                  <div className="grid size-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-600">
                    {index + 1}
                  </div>

                  <div>
                    <p className="text-[12px] font-semibold text-slate-800">
                      {
                        action.title
                      }
                    </p>

                    {action.action ? (
                      <p className="mt-1 text-[11px] leading-5 text-slate-500">
                        {
                          action.action
                        }
                      </p>
                    ) : null}

                    {action.expected_improvement ? (
                      <p className="mt-1 text-[10px] leading-4 text-indigo-500">
                        {
                          action.expected_improvement
                        }
                      </p>
                    ) : null}
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default function AdminConsultationsPage() {
  const [
    url,
    setUrl,
  ] = useState("");

  const [
    consultationMode,
    setConsultationMode,
  ] = useState<ConsultationMode>(
    "website",
  );

  const [
    presenceForm,
    setPresenceForm,
  ] = useState<BusinessPresenceConsultationInput>(
    emptyPresenceForm,
  );

  const [
    generating,
    setGenerating,
  ] = useState(false);

  const [
    loadingHistory,
    setLoadingHistory,
  ] = useState(true);

  const [
    loadingReport,
    setLoadingReport,
  ] = useState(false);

  const [
    downloadingPdf,
    setDownloadingPdf,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    history,
    setHistory,
  ] = useState<
    WebsiteAuditHistoryItem[]
  >([]);

  const [
    presenceHistory,
    setPresenceHistory,
  ] = useState<
    BusinessPresenceHistoryItem[]
  >([]);

  const [
    historySearch,
    setHistorySearch,
  ] = useState("");

  const [
    selected,
    setSelected,
  ] = useState<WebsiteConsultationReport | null>(
    null,
  );

  const [
    selectedSource,
    setSelectedSource,
  ] = useState<SelectedSource>(
    null,
  );

  const loadHistory =
    useCallback(
      async () => {
        try {
          setLoadingHistory(
            true,
          );

          const [
            websiteResult,
            presenceResult,
          ] = await Promise.all([
            getAdminWebsiteAudits(
              50,
            ),
            getAdminBusinessPresenceAudits(
              50,
            ),
          ]);

          setHistory(
            websiteResult.reports,
          );

          setPresenceHistory(
            presenceResult.reports,
          );
        } catch (
          requestError
        ) {
          setError(
            getApiErrorMessage(
              requestError,
              "Unable to load consultation history.",
            ),
          );
        } finally {
          setLoadingHistory(
            false,
          );
        }
      },
      [],
    );

  const openReport =
    useCallback(
      async (
        publicId: string,
      ) => {
        try {
          setLoadingReport(
            true,
          );
          setError("");

          const report =
            await getAdminWebsiteAuditReport(
              publicId,
            );

          setSelected(
            report,
          );

          setSelectedSource(
            "website",
          );

          window.scrollTo({
            top: 0,
            behavior: "smooth",
          });
        } catch (
          requestError
        ) {
          setError(
            getApiErrorMessage(
              requestError,
              "Unable to load this consultation report.",
            ),
          );
        } finally {
          setLoadingReport(
            false,
          );
        }
      },
      [],
    );

  const openPresenceReport =
    useCallback(
      async (
        publicId: string,
      ) => {
        try {
          setLoadingReport(
            true,
          );

          setError("");

          const presenceReport =
            await getAdminBusinessPresenceAuditReport(
              publicId,
            );

          setSelected(
            normalizeBusinessPresenceReport(
              presenceReport,
            ),
          );

          setSelectedSource(
            "presence",
          );

          window.scrollTo({
            top: 0,
            behavior: "smooth",
          });
        } catch (
          requestError
        ) {
          setError(
            getApiErrorMessage(
              requestError,
              "Unable to load this digital presence report.",
            ),
          );
        } finally {
          setLoadingReport(
            false,
          );
        }
      },
      [],
    );

  useEffect(() => {
    const timer =
      window.setTimeout(
        () => {
          void loadHistory();
        },
        0,
      );

    return () => {
      window.clearTimeout(
        timer,
      );
    };
  }, [loadHistory]);

  const filteredHistory =
    useMemo<
      ConsultationHistoryItem[]
    >(() => {
      const items:
        ConsultationHistoryItem[] =
          consultationMode ===
          "website"
            ? history.map(
                (
                  item:
                    WebsiteAuditHistoryItem,
                ) => ({
                  public_id:
                    item.public_id,

                  domain:
                    item.domain,

                  overall_score:
                    item.overall_score,

                  consultation_status:
                    item.consultation_status,

                  scanned_at:
                    item.scanned_at,

                  kind:
                    "website",
                }),
              )
            : presenceHistory.map(
                (
                  item:
                    BusinessPresenceHistoryItem,
                ) => ({
                  public_id:
                    item.public_id,

                  domain:
                    item.business_name,

                  overall_score:
                    item.overall_score,

                  consultation_status:
                    item.consultation_status,

                  scanned_at:
                    item.scanned_at,

                  kind:
                    "presence",
                }),
              );

      const query =
        historySearch
          .trim()
          .toLowerCase();

      if (!query) {
        return items;
      }

      return items.filter(
        (item) =>
          item.domain
            .toLowerCase()
            .includes(query) ||
          item.public_id
            .toLowerCase()
            .includes(query),
      );
    }, [
      consultationMode,
      history,
      presenceHistory,
      historySearch,
    ]);

  async function handleSubmit(
    event: FormEvent,
  ) {
    event.preventDefault();

    const target =
      url.trim();

    if (!target) {
      setError(
        "Enter a website domain or URL.",
      );
      return;
    }

    try {
      setGenerating(
        true,
      );
      setError("");

      const result =
        await runAdminWebsiteConsultation(
          target,
        );

      await Promise.all([
        loadHistory(),
        openReport(
          result.report
            .public_id,
        ),
      ]);

      setUrl("");
    } catch (
      requestError
    ) {
      /*
       * A partial measured report can
       * still be saved when AI is
       * temporarily unavailable.
       */
      await loadHistory();

      setError(
        getApiErrorMessage(
          requestError,
          "Unable to complete the website consultation.",
        ),
      );
    } finally {
      setGenerating(
        false,
      );
    }
  }

  async function handlePresenceSubmit(
    event: FormEvent,
  ) {
    event.preventDefault();

    if (
      !presenceForm.business_name.trim()
      || !presenceForm.category.trim()
      || !presenceForm.city.trim()
      || !presenceForm.country.trim()
    ) {
      setError(
        "Business name, category, city and country are required.",
      );

      return;
    }

    try {
      setGenerating(
        true,
      );

      setError("");

      const payload:
        BusinessPresenceConsultationInput = {
          ...presenceForm,

          services:
            presenceForm.services
              ?.map(
                (service) =>
                  service.trim(),
              )
              .filter(Boolean)
              ?? [],
        };

      const result =
        await runAdminBusinessPresenceConsultation(
          payload,
        );

      await Promise.all([
        loadHistory(),

        openPresenceReport(
          result.report
            .public_id,
        ),
      ]);

      setPresenceForm({
        ...emptyPresenceForm,
      });
    } catch (
      requestError
    ) {
      await loadHistory();

      setError(
        getApiErrorMessage(
          requestError,
          "Unable to complete the digital presence consultation.",
        ),
      );
    } finally {
      setGenerating(
        false,
      );
    }
  }

  async function handleDownloadPdf() {
    const publicId =
      selected?.report
        .public_id;

    if (!publicId) {
      return;
    }

    try {
      setDownloadingPdf(true);
      setError("");

      if (
        selectedSource ===
        "presence"
      ) {
        await downloadAdminBusinessPresencePdf(
          publicId,
        );
      } else {
        await downloadAdminWebsiteAuditPdf(
          publicId,
        );
      }
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to download the PDF report.",
        ),
      );
    } finally {
      setDownloadingPdf(false);
    }
  }

  const score =
    selected?.scorecard
      .overall_score ?? 0;

  const scoreStyle =
    scoreTone(score);

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Growth intelligence
          </p>

          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
            Business consultations
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Create evidence-based consultations
            for businesses with a website or
            businesses that currently rely on
            social media, Google profiles and
            direct customer contact.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void loadHistory()
          }
          disabled={
            loadingHistory
          }
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`size-4 ${
              loadingHistory
                ? "animate-spin"
                : ""
            }`}
          />
          Refresh history
        </button>
      </header>

      <section className="rounded-xl border border-[#e2e5ed] bg-white p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
            <Search className="size-4" />
          </div>

          <div>
            <p className="text-[13px] font-semibold text-slate-900">
              Run a consultation
            </p>

            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              Choose the type of business
              consultation. Vizo measures
              available evidence first, then
              uses AI only to interpret the
              measured findings.
            </p>
          </div>
        </div>

        <div className="mt-4 inline-flex rounded-lg border border-[#dfe3ec] bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => {
              setConsultationMode(
                "website",
              );
              setSelected(null);
              setSelectedSource(null);
              setError("");
            }}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-[11px] font-semibold transition ${
              consultationMode ===
              "website"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Globe2 className="size-3.5" />
            Website
          </button>

          <button
            type="button"
            onClick={() => {
              setConsultationMode(
                "presence",
              );
              setSelected(null);
              setSelectedSource(null);
              setError("");
            }}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-[11px] font-semibold transition ${
              consultationMode ===
              "presence"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Target className="size-3.5" />
            Business without website
          </button>
        </div>

        {consultationMode ===
        "website" ? (
          <>
            <form
              onSubmit={
                handleSubmit
              }
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Globe2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={url}
                  disabled={
                    generating
                  }
                  onChange={(
                    event,
                  ) =>
                    setUrl(
                      event.target
                        .value,
                    )
                  }
                  placeholder="example.com or https://example.com"
                  className="h-11 w-full rounded-lg border border-[#dfe3ec] bg-white pl-10 pr-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                />
              </div>

              <button
                type="submit"
                disabled={
                  generating
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#6267ef] px-5 text-[12px] font-semibold text-white transition hover:bg-[#555be7] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}

                {generating
                  ? "Analyzing website..."
                  : "Generate website consultation"}
              </button>
            </form>

            {generating ? (
              <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
                <Clock3 className="size-3.5" />
                Website scanning and AI interpretation can take longer than normal Vizo requests.
              </div>
            ) : null}
          </>
        ) : (
          <form
            onSubmit={
              handlePresenceSubmit
            }
            className="mt-5 space-y-4"
          >
            <div>
              <p className="text-[12px] font-semibold text-slate-800">
                Business identity
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                No website is required. Enter what is currently known about the business.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <input
                required
                value={
                  presenceForm.business_name
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      business_name:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Business name *"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />

              <input
                required
                value={
                  presenceForm.category
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      category:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Business category *"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />

              <input
                required
                value={
                  presenceForm.city
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      city:
                        event.target.value,
                    }),
                  )
                }
                placeholder="City *"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />

              <input
                required
                value={
                  presenceForm.country
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      country:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Country *"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />
            </div>

            <div>
              <p className="text-[12px] font-semibold text-slate-800">
                Customer contact
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <input
                value={
                  presenceForm.phone ??
                  ""
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      phone:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Phone"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />

              <input
                value={
                  presenceForm.whatsapp ??
                  ""
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      whatsapp:
                        event.target.value,
                    }),
                  )
                }
                placeholder="WhatsApp"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />

              <input
                type="email"
                value={
                  presenceForm.email ??
                  ""
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      email:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Email"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />
            </div>

            <textarea
              value={
                presenceForm.description ??
                ""
              }
              onChange={(event) =>
                setPresenceForm(
                  (current) => ({
                    ...current,
                    description:
                      event.target.value,
                  }),
                )
              }
              rows={3}
              placeholder="Short business description"
              className="w-full rounded-lg border border-[#dfe3ec] px-3 py-2 text-[12px] outline-none focus:border-indigo-300"
            />

            <input
              value={
                presenceForm.services
                  ?.join(", ") ??
                ""
              }
              onChange={(event) =>
                setPresenceForm(
                  (current) => ({
                    ...current,
                    services:
                      event.target.value
                        .split(",")
                        .map(
                          (service) =>
                            service.trim(),
                        )
                        .filter(Boolean),
                  }),
                )
              }
              placeholder="Services, separated by commas"
              className="h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
            />

            <div>
              <p className="text-[12px] font-semibold text-slate-800">
                Social media profiles
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                Add only profiles you know belong to the business.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {[
                [
                  "facebook_url",
                  "Facebook URL",
                ],
                [
                  "instagram_url",
                  "Instagram URL",
                ],
                [
                  "tiktok_url",
                  "TikTok URL",
                ],
                [
                  "linkedin_url",
                  "LinkedIn URL",
                ],
                [
                  "youtube_url",
                  "YouTube URL",
                ],
              ].map(
                ([
                  field,
                  label,
                ]) => (
                  <input
                    key={field}
                    type="url"
                    value={
                      presenceForm[
                        field as keyof BusinessPresenceConsultationInput
                      ] as string ??
                      ""
                    }
                    onChange={(event) =>
                      setPresenceForm(
                        (current) => ({
                          ...current,
                          [field]:
                            event.target.value,
                        }),
                      )
                    }
                    placeholder={label}
                    className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
                  />
                ),
              )}
            </div>

            <div>
              <p className="text-[12px] font-semibold text-slate-800">
                Google presence
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <input
                type="url"
                value={
                  presenceForm.google_maps_url ??
                  ""
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      google_maps_url:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Google Maps URL"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />

              <input
                type="url"
                value={
                  presenceForm.google_business_url ??
                  ""
                }
                onChange={(event) =>
                  setPresenceForm(
                    (current) => ({
                      ...current,
                      google_business_url:
                        event.target.value,
                    }),
                  )
                }
                placeholder="Google Business Profile URL"
                className="h-10 rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300"
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <p className="max-w-xl text-[10px] leading-5 text-slate-400">
                Vizo scores only the information and profile evidence supplied here. External search, follower counts, reviews and AI visibility are not claimed unless separately measured.
              </p>

              <button
                type="submit"
                disabled={
                  generating
                }
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#6267ef] px-5 text-[12px] font-semibold text-white transition hover:bg-[#555be7] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}

                {generating
                  ? "Generating..."
                  : "Generate Digital Presence Consultation"}
              </button>
            </div>
          </form>
        )}
      </section>

      {error ? (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-[12px] text-rose-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0">
          {loadingReport ? (
            <div className="grid min-h-[500px] place-items-center rounded-xl border border-[#e2e5ed] bg-white">
              <div className="text-center">
                <Loader2 className="mx-auto size-8 animate-spin text-indigo-500" />

                <p className="mt-3 text-[11px] text-slate-500">
                  Loading consultation
                  report...
                </p>
              </div>
            </div>
          ) : selected ? (
            <div className="space-y-5">
              <section className="overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
                <div className="grid gap-0 lg:grid-cols-[220px_minmax(0,1fr)]">
                  <div className="flex flex-col justify-center border-b border-slate-100 p-5 lg:border-b-0 lg:border-r">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Overall score
                    </p>

                    <div className="mt-3 flex items-end gap-1">
                      <span
                        className={`text-[46px] font-semibold leading-none tracking-[-0.04em] ${scoreStyle.text}`}
                      >
                        {score}
                      </span>

                      <span className="pb-1 text-[13px] text-slate-400">
                        /100
                      </span>
                    </div>

                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${scoreStyle.bar}`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              score,
                            ),
                          )}%`,
                        }}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span
                        className={`rounded-md px-2 py-1 text-[10px] font-semibold ${scoreStyle.soft} ${scoreStyle.text}`}
                      >
                        {
                          selected
                            .scorecard
                            .status
                        }
                      </span>

                      {selected
                        .scorecard
                        .grade ? (
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                          Grade{" "}
                          {
                            selected
                              .scorecard
                              .grade
                          }
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
                          Consultation report
                        </p>

                        <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-slate-900">
                          {
                            selected
                              .report
                              .domain
                          }
                        </h2>

                        <p className="mt-1 text-[10px] text-slate-400">
                          {
                            selected
                              .report
                              .public_id
                          }
                          {" · "}
                          {dateTime(
                            selected
                              .report
                              .scanned_at,
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadPdf()
                          }
                          disabled={
                            downloadingPdf
                          }
                          className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-[11px] font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {downloadingPdf ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Download className="size-3.5" />
                          )}

                          {downloadingPdf
                            ? "Preparing PDF..."
                            : selectedSource ===
                                "presence"
                              ? "Download Digital Presence PDF"
                              : "Download Fix Report PDF"}
                        </button>

                        {selected
                          .report
                          .final_url ? (
                          <a
                            href={
                              selected
                                .report
                                .final_url
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
                          >
                            Visit website
                            <ExternalLink className="size-3.5" />
                          </a>
                        ) : null}
                      </div>
                    </div>

                    <p className="mt-5 text-[13px] leading-6 text-slate-600">
                      {
                        selected
                          .executive_summary
                          .assessment
                      }
                    </p>

                    {selected
                      .executive_summary
                      .business_opportunity ? (
                      <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-500">
                          Business opportunity
                        </p>

                        <p className="mt-1.5 text-[11px] leading-5 text-slate-600">
                          {
                            selected
                              .executive_summary
                              .business_opportunity
                          }
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>

              <section className="grid overflow-hidden rounded-xl border border-[#e2e5ed] bg-white sm:grid-cols-2 xl:grid-cols-5">
                {Object.entries(
                  selected
                    .scorecard
                    .categories,
                ).map(
                  ([
                    key,
                    category,
                  ]) => {
                    const value =
                      Number(
                        category.score ??
                          0,
                      );

                    const tone =
                      scoreTone(
                        value,
                      );

                    return (
                      <div
                        key={key}
                        className="border-b border-r border-slate-100 p-4 last:border-r-0 sm:[&:nth-last-child(-n+2)]:border-b-0 xl:border-b-0"
                      >
                        <p className="text-[10px] font-medium leading-4 text-slate-400">
                          {categoryLabel(
                            key,
                          )}
                        </p>

                        <p
                          className={`mt-2 text-[24px] font-semibold ${tone.text}`}
                        >
                          {value}
                        </p>

                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${tone.bar}`}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  value,
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  },
                )}
              </section>

              <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#e2e5ed] bg-white">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-[13px] font-semibold text-slate-900">
                      Strengths
                    </p>

                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Observable signals
                      already working well
                    </p>
                  </div>

                  <div className="px-4">
                    {selected
                      .strengths
                      .length === 0 ? (
                      <p className="py-8 text-center text-[11px] text-slate-400">
                        No strengths
                        recorded.
                      </p>
                    ) : (
                      selected.strengths.map(
                        (
                          finding,
                          index,
                        ) => (
                          <FindingRow
                            key={
                              finding.key ??
                              index
                            }
                            finding={
                              finding
                            }
                            positive
                          />
                        ),
                      )
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#e2e5ed] bg-white">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-[13px] font-semibold text-slate-900">
                      Issues to address
                    </p>

                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Measured gaps affecting
                      readiness
                    </p>
                  </div>

                  <div className="px-4">
                    {selected.issues
                      .length === 0 ? (
                      <p className="py-8 text-center text-[11px] text-slate-400">
                        No issues recorded.
                      </p>
                    ) : (
                      selected.issues.map(
                        (
                          finding,
                          index,
                        ) => (
                          <FindingRow
                            key={
                              finding.key ??
                              index
                            }
                            finding={
                              finding
                            }
                          />
                        ),
                      )
                    )}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-[#e2e5ed] bg-white">
                <div className="border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Target className="size-4 text-indigo-500" />

                    <p className="text-[13px] font-semibold text-slate-900">
                      Quick wins
                    </p>
                  </div>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Highest-value actions to
                    start with
                  </p>
                </div>

                <div className="grid gap-px bg-slate-100 md:grid-cols-2">
                  {selected.quick_wins.map(
                    (
                      item,
                      index,
                    ) => (
                      <div
                        key={`${item.title}-${index}`}
                        className="bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[12px] font-semibold text-slate-800">
                            {
                              item.title
                            }
                          </p>

                          {item.priority ? (
                            <span
                              className={`shrink-0 rounded-md border px-2 py-0.5 text-[9px] font-semibold uppercase ${priorityTone(
                                item.priority,
                              )}`}
                            >
                              {
                                item.priority
                              }
                            </span>
                          ) : null}
                        </div>

                        {item.why ? (
                          <p className="mt-2 text-[11px] leading-5 text-slate-500">
                            {
                              item.why
                            }
                          </p>
                        ) : null}

                        {item.action ? (
                          <p className="mt-2 text-[11px] leading-5 text-slate-700">
                            <span className="font-semibold">
                              Action:
                            </span>{" "}
                            {
                              item.action
                            }
                          </p>
                        ) : null}
                      </div>
                    ),
                  )}
                </div>
              </section>

              <div className="grid gap-4 xl:grid-cols-3">
                <ActionColumn
                  title="First 30 days"
                  subtitle="Foundation and quick fixes"
                  actions={
                    selected
                      .action_plan
                      .days_30
                  }
                />

                <ActionColumn
                  title="Days 31–60"
                  subtitle="Content and discoverability"
                  actions={
                    selected
                      .action_plan
                      .days_60
                  }
                />

                <ActionColumn
                  title="Days 61–90"
                  subtitle="Measurement and growth"
                  actions={
                    selected
                      .action_plan
                      .days_90
                  }
                />
              </div>

              <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#e2e5ed] bg-white">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="size-4 text-indigo-500" />
                      <p className="text-[13px] font-semibold text-slate-900">
                        How Vizo can help
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {selected.vizo_help
                      .length === 0 ? (
                      <p className="p-6 text-center text-[11px] text-slate-400">
                        No Vizo recommendations
                        available.
                      </p>
                    ) : (
                      selected.vizo_help.map(
                        (
                          item,
                          index,
                        ) => (
                          <div
                            key={`${item.vizo_feature}-${index}`}
                            className="p-4"
                          >
                            <p className="text-[12px] font-semibold text-slate-800">
                              {
                                item.vizo_feature ??
                                "Vizo"
                              }
                            </p>

                            {item.problem ? (
                              <p className="mt-1 text-[10px] text-slate-400">
                                Addresses:{" "}
                                {
                                  item.problem
                                }
                              </p>
                            ) : null}

                            {item.how_it_helps ? (
                              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                                {
                                  item.how_it_helps
                                }
                              </p>
                            ) : null}
                          </div>
                        ),
                      )
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#e2e5ed] bg-white">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="size-4 text-emerald-500" />
                      <p className="text-[13px] font-semibold text-slate-900">
                        Progress
                      </p>
                    </div>
                  </div>

                  {selected.progress
                    .available ? (
                    <div className="p-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-slate-50 p-3">
                          <p className="text-[9px] uppercase tracking-wide text-slate-400">
                            Score change
                          </p>

                          <p
                            className={`mt-1 text-[22px] font-semibold ${
                              Number(
                                selected
                                  .progress
                                  .score_change ??
                                  0,
                              ) >= 0
                                ? "text-emerald-600"
                                : "text-rose-600"
                            }`}
                          >
                            {Number(
                              selected
                                .progress
                                .score_change ??
                                0,
                            ) > 0
                              ? "+"
                              : ""}
                            {
                              selected
                                .progress
                                .score_change
                            }
                          </p>
                        </div>

                        <div className="rounded-lg bg-slate-50 p-3">
                          <p className="text-[9px] uppercase tracking-wide text-slate-400">
                            Trend
                          </p>

                          <p className="mt-1 text-[14px] font-semibold capitalize text-slate-800">
                            {
                              selected
                                .progress
                                .trend
                            }
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                        <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                          <p className="text-[18px] font-semibold text-emerald-700">
                            {
                              selected
                                .progress
                                .summary
                                ?.resolved_issue_count ??
                              0
                            }
                          </p>
                          <p className="mt-1 text-[9px] text-emerald-600">
                            Resolved issues
                          </p>
                        </div>

                        <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-3">
                          <p className="text-[18px] font-semibold text-indigo-700">
                            {
                              selected
                                .progress
                                .summary
                                ?.new_strength_count ??
                              0
                            }
                          </p>
                          <p className="mt-1 text-[9px] text-indigo-600">
                            New strengths
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5">
                      <div className="rounded-lg bg-slate-50 p-4">
                        <p className="text-[12px] font-semibold text-slate-700">
                          Baseline audit
                        </p>

                        <p className="mt-1 text-[11px] leading-5 text-slate-500">
                          {selected
                            .progress
                            .message ??
                            "Run another consultation later to measure improvement against this baseline."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-xl border border-[#e2e5ed] bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[12px] font-semibold text-slate-800">
                      Measurement integrity
                    </p>

                    <p className="mt-1 text-[10px] leading-5 text-slate-400">
                      Coverage:{" "}
                      {
                        selected
                          .scorecard
                          .measurement_coverage
                      }
                      % · AI changed score:{" "}
                      {selected.ai
                        .score_changed_by_ai
                        ? "Yes"
                        : "No"}
                      {selected.ai
                        .model
                        ? ` · ${selected.ai.model}`
                        : ""}
                    </p>
                  </div>

                  <span className="rounded-md bg-slate-100 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                    {
                      selected
                        .report
                        .consultation_status
                    }
                  </span>
                </div>

                {selected.disclaimers
                  .length > 0 ? (
                  <div className="mt-3 border-t border-slate-100 pt-3">
                    {selected.disclaimers.map(
                      (
                        disclaimer,
                        index,
                      ) => (
                        <p
                          key={index}
                          className="text-[9px] leading-4 text-slate-400"
                        >
                          {disclaimer}
                        </p>
                      ),
                    )}
                  </div>
                ) : null}
              </section>
            </div>
          ) : (
            <div className="grid min-h-[480px] place-items-center rounded-xl border border-dashed border-slate-300 bg-white">
              <div className="max-w-sm px-6 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-full bg-indigo-50 text-indigo-500">
                  <Sparkles className="size-5" />
                </div>

                <h2 className="mt-4 text-[16px] font-semibold text-slate-900">
                  Start a business
                  consultation
                </h2>

                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  Generate a website or
                  digital presence report,
                  or select a previous
                  consultation from history.
                </p>
              </div>
            </div>
          )}
        </main>

        <aside className="min-w-0">
          <section className="sticky top-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
            <div className="border-b border-slate-100 p-4">
              <div className="flex items-center gap-2">
                <History className="size-4 text-indigo-500" />

                <p className="text-[13px] font-semibold text-slate-900">
                  Consultation history
                </p>
              </div>

              <p className="mt-1 text-[10px] text-slate-400">
                Recent saved website
                reports
              </p>

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />

                <input
                  value={
                    historySearch
                  }
                  onChange={(
                    event,
                  ) =>
                    setHistorySearch(
                      event.target
                        .value,
                    )
                  }
                  placeholder={
                    consultationMode ===
                    "website"
                      ? "Search domain..."
                      : "Search business..."
                  }
                  className="h-9 w-full rounded-lg border border-[#dfe3ec] bg-white pl-9 pr-3 text-[11px] text-slate-700 outline-none focus:border-indigo-300"
                />
              </div>
            </div>

            <div className="max-h-[680px] overflow-y-auto">
              {loadingHistory ? (
                <div className="grid min-h-40 place-items-center">
                  <Loader2 className="size-5 animate-spin text-indigo-500" />
                </div>
              ) : filteredHistory
                  .length === 0 ? (
                <div className="p-8 text-center">
                  <History className="mx-auto size-7 text-slate-300" />

                  <p className="mt-2 text-[11px] text-slate-400">
                    No consultations
                    found.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredHistory.map(
                    (item) => {
                      const active =
                        selected
                          ?.report
                          .public_id ===
                          item.public_id &&
                        selectedSource ===
                          item.kind;

                      const tone =
                        scoreTone(
                          item.overall_score,
                        );

                      return (
                        <button
                          type="button"
                          key={
                            item.public_id
                          }
                          onClick={() => {
                            if (
                              item.kind ===
                              "presence"
                            ) {
                              void openPresenceReport(
                                item.public_id,
                              );

                              return;
                            }

                            void openReport(
                              item.public_id,
                            );
                          }}
                          className={`w-full p-4 text-left transition ${
                            active
                              ? "bg-indigo-50/60"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold text-slate-800">
                                {
                                  item.domain
                                }
                              </p>

                              <p className="mt-1 truncate text-[9px] text-slate-400">
                                {
                                  item.public_id
                                }
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[16px] font-semibold ${tone.text}`}
                              >
                                {
                                  item.overall_score
                                }
                              </span>

                              <ChevronRight className="size-3.5 text-slate-300" />
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-[9px] text-slate-400">
                              {dateTime(
                                item.scanned_at,
                              )}
                            </span>

                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8px] font-semibold uppercase text-slate-500">
                              {
                                item.consultation_status
                              }
                            </span>
                          </div>
                        </button>
                      );
                    },
                  )}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      <div className="flex items-center justify-end">
        <p className="inline-flex items-center gap-1 text-[9px] text-slate-400">
          Reports measure observable
          website signals and provide
          guidance, not guaranteed
          rankings or business results.
          <ArrowUpRight className="size-3" />
        </p>
      </div>
    </div>
  );
}
