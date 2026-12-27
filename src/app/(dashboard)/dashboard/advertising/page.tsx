"use client";

import {
  AlertCircle,
  ArrowRight,
  LoaderCircle,
  Megaphone,
  Plus,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  getAdvertisingCampaign,
  getAdvertisingCampaigns,
  getAdvertisingError,
} from "@/services/advertising.service";
import type {
  AdvertisingCampaign,
  AdvertisingMetric,
} from "@/types/advertising";

const statusText: Record<string, string> = {
  draft: "text-slate-600",
  submitted: "text-blue-700",
  payment_pending: "text-amber-700",
  under_review: "text-violet-700",
  approved: "text-emerald-700",
  rejected: "text-rose-700",
  scheduled: "text-indigo-700",
  active: "text-emerald-700",
  paused: "text-orange-700",
  completed: "text-blue-700",
  cancelled: "text-slate-500",
};

const statusDot: Record<string, string> = {
  draft: "bg-slate-400",
  submitted: "bg-blue-500",
  payment_pending: "bg-amber-500",
  under_review: "bg-violet-500",
  approved: "bg-emerald-500",
  rejected: "bg-rose-500",
  scheduled: "bg-indigo-500",
  active: "bg-emerald-500",
  paused: "bg-orange-500",
  completed: "bg-blue-500",
  cancelled: "bg-slate-400",
};

function label(value: string): string {
  return value
    .split("_")
    .map(
      (part) =>
        part.charAt(0).toUpperCase() +
        part.slice(1),
    )
    .join(" ");
}

function money(
  value: string | number,
  currency = "RWF",
): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits:
      currency === "RWF" ? 0 : 2,
  }).format(Number(value || 0));
}

function date(
  value?: string | null,
): string {
  if (!value) {
    return "—";
  }

  const parsed = new Date(value);

  if (
    Number.isNaN(
      parsed.getTime(),
    )
  ) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "en",
    {
      dateStyle: "medium",
    },
  ).format(parsed);
}

function Status({
  status,
}: {
  status: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${
        statusText[status] ??
        "text-slate-600"
      }`}
    >
      <span
        className={`size-2 rounded-full ${
          statusDot[status] ??
          "bg-slate-400"
        }`}
      />

      {label(status)}
    </span>
  );
}

function total(
  metrics: AdvertisingMetric[],
  field:
    | "impressions"
    | "reach"
    | "clicks"
    | "leads"
    | "bookings"
    | "phone_calls"
    | "whatsapp_messages"
    | "amount_spent",
): number {
  return metrics.reduce(
    (sum, metric) =>
      sum +
      Number(
        metric[field] || 0,
      ),
    0,
  );
}

export default function AdvertisingPage() {
  const {
    selectedBusiness,
    selectedBusinessId,
    isLoading:
      businessLoading,
  } =
    useBusinessWorkspace();

  const [
    campaigns,
    setCampaigns,
  ] =
    useState<
      AdvertisingCampaign[]
    >([]);

  const [
    selectedCampaign,
    setSelectedCampaign,
  ] =
    useState<
      AdvertisingCampaign | null
    >(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    loadingDetails,
    setLoadingDetails,
  ] = useState(false);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const loadCampaigns =
    useCallback(
      async (
        refresh = false,
      ) => {
        if (
          !selectedBusinessId
        ) {
          setCampaigns([]);
          setSelectedCampaign(
            null,
          );
          setLoading(false);
          return;
        }

        try {
          if (refresh) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const result =
            await getAdvertisingCampaigns(
              selectedBusinessId,
              {
                per_page: 50,
              },
            );

          setCampaigns(
            result.campaigns,
          );

          if (
            result.campaigns
              .length
          ) {
            const first =
              result.campaigns[0];

            const campaign =
              await getAdvertisingCampaign(
                selectedBusinessId,
                first.public_id,
              );

            setSelectedCampaign(
              campaign,
            );
          } else {
            setSelectedCampaign(
              null,
            );
          }
        } catch (
          requestError
        ) {
          setError(
            getAdvertisingError(
              requestError,
              "Unable to load advertising campaigns.",
            ),
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [selectedBusinessId],
    );

  useEffect(() => {
    const initialLoad =
      window.setTimeout(
        () => {
          void loadCampaigns();
        },
        0,
      );

    return () => {
      window.clearTimeout(
        initialLoad,
      );
    };
  }, [loadCampaigns]);

  async function selectCampaign(
    campaignId: string,
  ) {
    if (
      !selectedBusinessId
    ) {
      return;
    }

    try {
      setLoadingDetails(true);
      setError("");

      const campaign =
        await getAdvertisingCampaign(
          selectedBusinessId,
          campaignId,
        );

      setSelectedCampaign(
        campaign,
      );
    } catch (
      requestError
    ) {
      setError(
        getAdvertisingError(
          requestError,
          "Unable to load campaign details.",
        ),
      );
    } finally {
      setLoadingDetails(
        false,
      );
    }
  }

  const summary =
    useMemo(() => {
      const active =
        campaigns.filter(
          (campaign) =>
            campaign.status ===
            "active",
        ).length;

      const pending =
        campaigns.filter(
          (campaign) =>
            [
              "payment_pending",
              "under_review",
              "approved",
              "scheduled",
            ].includes(
              campaign.status,
            ),
        ).length;

      const totalBudget =
        campaigns.reduce(
          (sum, campaign) =>
            sum +
            Number(
              campaign.advertising_budget ||
                0,
            ),
          0,
        );

      return {
        total:
          campaigns.length,
        active,
        pending,
        totalBudget,
      };
    }, [campaigns]);

  const metrics =
    selectedCampaign
      ?.metrics ?? [];

  const performance = [
    {
      label: "Impressions",
      value: total(
        metrics,
        "impressions",
      ),
    },
    {
      label: "Reach",
      value: total(
        metrics,
        "reach",
      ),
    },
    {
      label: "Clicks",
      value: total(
        metrics,
        "clicks",
      ),
    },
    {
      label: "Leads",
      value: total(
        metrics,
        "leads",
      ),
    },
    {
      label: "Bookings",
      value: total(
        metrics,
        "bookings",
      ),
    },
    {
      label: "WhatsApp",
      value: total(
        metrics,
        "whatsapp_messages",
      ),
    },
    {
      label: "Calls",
      value: total(
        metrics,
        "phone_calls",
      ),
    },
  ];

  if (
    businessLoading ||
    loading
  ) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-indigo-500"
            size={28}
          />

          <p className="mt-3 text-[13px] text-slate-500">
            Loading advertising
            campaigns...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-2xl border border-slate-200 bg-white px-6 py-10 text-center">
        <Megaphone
          className="mx-auto text-slate-300"
          size={32}
        />

        <h1 className="mt-3 text-[18px] font-semibold text-slate-900">
          Select a business
        </h1>

        <p className="mt-1 text-[13px] text-slate-500">
          Select or create a
          business before managing
          advertising campaigns.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] pb-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.15em] text-indigo-500">
            Managed advertising
          </p>

          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] text-slate-900">
            Advertising campaigns
          </h1>

          <p className="mt-1.5 text-[14px] text-slate-500">
            Create, monitor and
            manage paid campaigns
            for{" "}
            {selectedBusiness.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() =>
              void loadCampaigns(
                true,
              )
            }
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[13px] font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh"}
          </button>

          <Link
            href="/dashboard/advertising/create"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-[13px] font-semibold text-white transition hover:bg-indigo-600"
          >
            <Plus size={15} />
            New campaign
          </Link>
        </div>
      </div>

      {error ? (
        <div className="mt-4 flex items-start gap-2 border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          <AlertCircle
            className="mt-0.5 shrink-0"
            size={16}
          />

          <p>{error}</p>
        </div>
      ) : null}

      {/* SUMMARY BAND */}
      <section className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white lg:grid-cols-4">
        <div className="px-5 py-4">
          <p className="text-[12px] text-slate-500">
            Campaigns
          </p>

          <p className="mt-1 text-[23px] font-semibold text-slate-900">
            {summary.total}
          </p>
        </div>

        <div className="border-l border-[#edf0f5] px-5 py-4">
          <p className="text-[12px] text-slate-500">
            Active
          </p>

          <p className="mt-1 text-[23px] font-semibold text-slate-900">
            {summary.active}
          </p>
        </div>

        <div className="border-l border-[#edf0f5] px-5 py-4">
          <p className="text-[12px] text-slate-500">
            In preparation
          </p>

          <p className="mt-1 text-[23px] font-semibold text-slate-900">
            {summary.pending}
          </p>
        </div>

        <div className="border-l border-[#edf0f5] px-5 py-4">
          <p className="text-[12px] text-slate-500">
            Advertising budget
          </p>

          <p className="mt-1 text-[23px] font-semibold text-slate-900">
            {money(
              summary.totalBudget,
              selectedBusiness.currency,
            )}
          </p>
        </div>
      </section>

      {!campaigns.length ? (
        <section className="mt-4 border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Megaphone
            className="mx-auto text-indigo-500"
            size={30}
          />

          <h2 className="mt-3 text-[17px] font-semibold text-slate-900">
            Start your first
            campaign
          </h2>

          <p className="mx-auto mt-1 max-w-lg text-[13px] leading-5 text-slate-500">
            Choose what you want
            to promote, your
            audience and your
            advertising budget.
          </p>

          <Link
            href="/dashboard/advertising/create"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-[13px] font-semibold text-white"
          >
            <Plus size={15} />
            Create campaign
          </Link>
        </section>
      ) : (
        <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="grid min-h-[545px] xl:grid-cols-[330px_minmax(0,1fr)]">
            {/* CAMPAIGN LIST */}
            <aside className="border-b border-[#e8ebf1] xl:border-b-0 xl:border-r">
              <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3.5">
                <div>
                  <h2 className="text-[15px] font-semibold text-slate-900">
                    Campaigns
                  </h2>

                  <p className="mt-0.5 text-[12px] text-slate-400">
                    Select a campaign
                    to review
                  </p>
                </div>

                <span className="text-[12px] text-slate-400">
                  {campaigns.length}
                </span>
              </div>

              <div className="divide-y divide-[#edf0f5]">
                {campaigns.map(
                  (campaign) => {
                    const selected =
                      selectedCampaign?.public_id ===
                      campaign.public_id;

                    return (
                      <button
                        key={
                          campaign.public_id
                        }
                        type="button"
                        onClick={() =>
                          void selectCampaign(
                            campaign.public_id,
                          )
                        }
                        className={`w-full border-l-2 px-4 py-4 text-left transition ${
                          selected
                            ? "border-indigo-500 bg-indigo-50/50"
                            : "border-transparent hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-slate-900">
                              {
                                campaign.name
                              }
                            </p>

                            <p className="mt-1 text-[12px] text-slate-500">
                              {label(
                                campaign.objective,
                              )}
                            </p>
                          </div>

                          <Status
                            status={
                              campaign.status
                            }
                          />
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span className="truncate text-[11px] text-slate-400">
                            {campaign.platforms
                              .map(label)
                              .join(", ")}
                          </span>

                          <span className="shrink-0 text-[12px] font-semibold text-slate-700">
                            {money(
                              campaign.advertising_budget,
                              campaign.currency,
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  },
                )}
              </div>
            </aside>

            {/* CAMPAIGN DETAILS */}
            <div className="relative min-w-0">
              {loadingDetails ? (
                <div className="absolute inset-0 z-20 grid place-items-center bg-white/80">
                  <LoaderCircle
                    className="animate-spin text-indigo-500"
                    size={24}
                  />
                </div>
              ) : null}

              {selectedCampaign ? (
                <>
                  {/* TITLE */}
                  <div className="flex flex-col gap-4 border-b border-[#e8ebf1] px-5 py-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <Status
                        status={
                          selectedCampaign.status
                        }
                      />

                      <h2 className="mt-2 text-[20px] font-semibold text-slate-900">
                        {
                          selectedCampaign.name
                        }
                      </h2>

                      <p className="mt-1 max-w-3xl text-[13px] leading-5 text-slate-500">
                        {
                          selectedCampaign.short_description
                        }
                      </p>
                    </div>

                    <div className="shrink-0 lg:text-right">
                      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-slate-400">
                        Campaign total
                      </p>

                      <p className="mt-1 text-[20px] font-semibold text-slate-900">
                        {money(
                          selectedCampaign.total_amount,
                          selectedCampaign.currency,
                        )}
                      </p>

                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Includes management
                        fee
                      </p>
                    </div>
                  </div>

                  {/* BASIC INFORMATION */}
                  <div className="grid grid-cols-2 border-b border-[#e8ebf1] lg:grid-cols-4">
                    <div className="px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Objective
                      </p>

                      <p className="mt-1 text-[13px] font-medium text-slate-800">
                        {label(
                          selectedCampaign.objective,
                        )}
                      </p>
                    </div>

                    <div className="border-l border-[#edf0f5] px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Platforms
                      </p>

                      <p className="mt-1 text-[13px] font-medium text-slate-800">
                        {selectedCampaign.platforms
                          .map(label)
                          .join(", ")}
                      </p>
                    </div>

                    <div className="border-l border-[#edf0f5] px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Campaign dates
                      </p>

                      <p className="mt-1 text-[13px] font-medium text-slate-800">
                        {date(
                          selectedCampaign.requested_start_date,
                        )}{" "}
                        –{" "}
                        {date(
                          selectedCampaign.requested_end_date,
                        )}
                      </p>
                    </div>

                    <div className="border-l border-[#edf0f5] px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Invoice
                      </p>

                      <p className="mt-1 text-[13px] font-medium text-slate-800">
                        {selectedCampaign.invoice
                          ? label(
                              selectedCampaign.invoice
                                .status,
                            )
                          : "Not created"}
                      </p>

                      {selectedCampaign.status ===
                      "payment_pending" ? (
                        <Link
                          href="/dashboard/billing"
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600"
                        >
                          Continue payment
                          <ArrowRight
                            size={11}
                          />
                        </Link>
                      ) : null}
                    </div>
                  </div>

                  {/* BUDGET */}
                  <div className="grid grid-cols-3 border-b border-[#e8ebf1] bg-slate-50/50">
                    <div className="px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Advertising budget
                      </p>

                      <p className="mt-1 text-[15px] font-semibold text-slate-900">
                        {money(
                          selectedCampaign.advertising_budget,
                          selectedCampaign.currency,
                        )}
                      </p>
                    </div>

                    <div className="border-l border-[#edf0f5] px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Management fee
                      </p>

                      <p className="mt-1 text-[15px] font-semibold text-slate-900">
                        {money(
                          selectedCampaign.management_fee,
                          selectedCampaign.currency,
                        )}
                      </p>
                    </div>

                    <div className="border-l border-[#edf0f5] px-5 py-3.5">
                      <p className="text-[11px] text-slate-400">
                        Amount spent
                      </p>

                      <p className="mt-1 text-[15px] font-semibold text-slate-900">
                        {money(
                          total(
                            metrics,
                            "amount_spent",
                          ),
                          selectedCampaign.currency,
                        )}
                      </p>
                    </div>
                  </div>

                  {/* PERFORMANCE */}
                  <div className="border-b border-[#e8ebf1] px-5 py-4">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <h3 className="text-[15px] font-semibold text-slate-900">
                          Campaign performance
                        </h3>

                        <p className="mt-0.5 text-[12px] text-slate-400">
                          Recorded delivery and
                          engagement metrics
                        </p>
                      </div>

                      <span className="text-[11px] text-slate-400">
                        {
                          metrics.length
                        }{" "}
                        metric records
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 border border-[#edf0f5] lg:grid-cols-7">
                      {performance.map(
                        (
                          item,
                          index,
                        ) => (
                          <div
                            key={
                              item.label
                            }
                            className={`px-3 py-3 ${
                              index > 0
                                ? "border-l border-[#edf0f5]"
                                : ""
                            }`}
                          >
                            <p className="text-[11px] text-slate-400">
                              {
                                item.label
                              }
                            </p>

                            <p className="mt-1 text-[16px] font-semibold text-slate-900">
                              {item.value.toLocaleString()}
                            </p>
                          </div>
                        ),
                      )}
                    </div>
                  </div>

                  {/* LOWER DETAIL AREA */}
                  <div className="grid lg:grid-cols-[minmax(0,1fr)_330px]">
                    {/* PROGRESS */}
                    <div className="border-b border-[#e8ebf1] px-5 py-4 lg:border-b-0 lg:border-r">
                      <h3 className="text-[15px] font-semibold text-slate-900">
                        Campaign progress
                      </h3>

                      <div className="mt-3">
                        {(
                          selectedCampaign.histories ??
                          []
                        ).length ? (
                          (
                            selectedCampaign.histories ??
                            []
                          ).map(
                            (
                              history,
                            ) => (
                              <div
                                key={
                                  history.id
                                }
                                className="grid grid-cols-[14px_minmax(0,1fr)_90px] gap-3 border-b border-[#edf0f5] py-3 last:border-b-0"
                              >
                                <div className="pt-1.5">
                                  <span className="block size-2 rounded-full bg-indigo-400" />
                                </div>

                                <div className="min-w-0">
                                  <p className="text-[13px] font-medium text-slate-800">
                                    {label(
                                      history.to_status,
                                    )}
                                  </p>

                                  <p className="mt-0.5 text-[12px] leading-5 text-slate-500">
                                    {history.note ||
                                      "Campaign status updated."}
                                  </p>
                                </div>

                                <p className="text-right text-[11px] text-slate-400">
                                  {date(
                                    history.created_at,
                                  )}
                                </p>
                              </div>
                            ),
                          )
                        ) : (
                          <p className="py-5 text-[13px] text-slate-400">
                            No campaign history
                            recorded yet.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* CAMPAIGN INFO */}
                    <aside className="px-5 py-4">
                      <h3 className="text-[15px] font-semibold text-slate-900">
                        Campaign information
                      </h3>

                      <dl className="mt-3 divide-y divide-[#edf0f5]">
                        <div className="py-2.5">
                          <dt className="text-[11px] text-slate-400">
                            Campaign ID
                          </dt>

                          <dd className="mt-0.5 break-all text-[12px] font-medium text-slate-700">
                            {
                              selectedCampaign.public_id
                            }
                          </dd>
                        </div>

                        <div className="py-2.5">
                          <dt className="text-[11px] text-slate-400">
                            External campaign
                          </dt>

                          <dd className="mt-0.5 break-all text-[12px] font-medium text-slate-700">
                            {selectedCampaign.external_campaign_id ||
                              "Not assigned"}
                          </dd>
                        </div>

                        <div className="py-2.5">
                          <dt className="text-[11px] text-slate-400">
                            Media
                          </dt>

                          <dd className="mt-0.5 text-[12px] font-medium text-slate-700">
                            {
                              selectedCampaign.media
                                .length
                            }{" "}
                            selected
                          </dd>
                        </div>

                        <div className="py-2.5">
                          <dt className="text-[11px] text-slate-400">
                            Submitted
                          </dt>

                          <dd className="mt-0.5 text-[12px] font-medium text-slate-700">
                            {date(
                              selectedCampaign.submitted_at,
                            )}
                          </dd>
                        </div>
                      </dl>

                      {selectedCampaign.review_note ? (
                        <div className="mt-4 border-l-2 border-indigo-300 pl-3">
                          <p className="text-[11px] font-medium text-slate-400">
                            Vizo review note
                          </p>

                          <p className="mt-1 text-[12px] leading-5 text-slate-600">
                            {
                              selectedCampaign.review_note
                            }
                          </p>
                        </div>
                      ) : null}
                    </aside>
                  </div>
                </>
              ) : (
                <div className="grid min-h-[500px] place-items-center text-[13px] text-slate-400">
                  Select a campaign
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
