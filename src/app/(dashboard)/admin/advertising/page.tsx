"use client";

import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Megaphone,
  Pause,
  Play,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";

import {
  approveAdminAdvertisingCampaign,
  completeAdminAdvertisingCampaign,
  getAdminAdvertisingCampaign,
  getAdminAdvertisingCampaigns,
  getAdminAdvertisingError,
  pauseAdminAdvertisingCampaign,
  rejectAdminAdvertisingCampaign,
  saveAdminAdvertisingMetrics,
  scheduleAdminAdvertisingCampaign,
  saveAdminAdvertisingCampaignControls,
  startAdminAdvertisingCampaign,
} from "@/services/admin-advertising.service";
import type {
  AdvertisingCampaign,
  AdvertisingMetricPayload,
  AdvertisingPagination,
} from "@/types/advertising";

const emptyPagination: AdvertisingPagination = {
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
};

const statuses = [
  "under_review",
  "approved",
  "scheduled",
  "active",
  "paused",
  "completed",
  "rejected",
  "payment_pending",
  "draft",
  "cancelled",
];

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  payment_pending: "bg-amber-50 text-amber-700",
  under_review: "bg-violet-50 text-violet-700",
  approved: "bg-emerald-50 text-emerald-700",
  scheduled: "bg-indigo-50 text-indigo-700",
  active: "bg-emerald-50 text-emerald-700",
  paused: "bg-orange-50 text-orange-700",
  completed: "bg-blue-50 text-blue-700",
  rejected: "bg-rose-50 text-rose-700",
  cancelled: "bg-slate-100 text-slate-600",
};

function label(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function money(value: string | number, currency = "RWF"): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "RWF" ? 0 : 2,
  }).format(Number(value || 0));
}

function date(value?: string | null): string {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
        statusColors[status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {label(status)}
    </span>
  );
}

export default function AdminAdvertisingPage() {
  const [campaigns, setCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [selected, setSelected] = useState<AdvertisingCampaign | null>(null);
  const [pagination, setPagination] =
    useState<AdvertisingPagination>(emptyPagination);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [reviewNote, setReviewNote] = useState("");
  const [externalId, setExternalId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  const [metricDate, setMetricDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [impressions, setImpressions] = useState("0");
  const [reach, setReach] = useState("0");
  const [clicks, setClicks] = useState("0");
  const [leads, setLeads] = useState("0");
  const [bookings, setBookings] = useState("0");
  const [phoneCalls, setPhoneCalls] = useState("0");
  const [whatsappMessages, setWhatsappMessages] = useState("0");
  const [amountSpent, setAmountSpent] = useState("0");

  const loadCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getAdminAdvertisingCampaigns({
        page,
        per_page: 15,
        status: status || undefined,
        search: search || undefined,
      });

      setCampaigns(result.campaigns);
      setPagination(result.pagination);

      if (
        selected &&
        !result.campaigns.some(
          (campaign) => campaign.public_id === selected.public_id,
        )
      ) {
        setSelected(null);
      }
    } catch (requestError) {
      setError(
        getAdminAdvertisingError(
          requestError,
          "Unable to load advertising campaigns.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, selected, status]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadCampaigns();
    }, 0);

    return () => {
      window.clearTimeout(initialLoad);
    };
  }, [loadCampaigns]);

  async function openCampaign(campaignId: string) {
    try {
      setLoadingDetails(true);
      setError("");
      setMessage("");

      const campaign = await getAdminAdvertisingCampaign(campaignId);

      setSelected(campaign);
      setReviewNote(campaign.review_note ?? "");
      setExternalId(campaign.external_campaign_id ?? "");
    } catch (requestError) {
      setError(
        getAdminAdvertisingError(
          requestError,
          "Unable to load campaign details.",
        ),
      );
    } finally {
      setLoadingDetails(false);
    }
  }

  async function refreshSelected(campaignId: string) {
    setSelected(await getAdminAdvertisingCampaign(campaignId));
    await loadCampaigns();
  }

  async function runAction(
    action: () => Promise<{ message?: string }>,
    successMessage: string,
  ) {
    if (!selected) return;

    try {
      setWorking(true);
      setError("");
      setMessage("");

      const response = await action();

      setMessage(response.message ?? successMessage);
      await refreshSelected(selected.public_id);
    } catch (requestError) {
      setError(getAdminAdvertisingError(requestError));
    } finally {
      setWorking(false);
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function saveMetrics(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selected) return;

    const payload: AdvertisingMetricPayload = {
      metric_date: metricDate,
      impressions: Number(impressions),
      reach: Number(reach),
      clicks: Number(clicks),
      leads: Number(leads),
      bookings: Number(bookings),
      phone_calls: Number(phoneCalls),
      whatsapp_messages: Number(whatsappMessages),
      amount_spent: Number(amountSpent),
    };

    await runAction(
      () => saveAdminAdvertisingMetrics(selected.public_id, payload),
      "Campaign metrics saved.",
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-7 sm:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Managed advertising
          </p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
            Advertising campaigns
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-slate-500">
            Review paid campaign requests, schedule launches and record
            performance results.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCampaigns()}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="size-5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {message ? (
        <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 className="size-5 shrink-0" />
          <p>{message}</p>
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 ">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_auto]">
          <form
            onSubmit={submitSearch}
            className="flex overflow-hidden rounded-xl border border-slate-300"
          >
            <Search className="ml-4 mt-3.5 size-4 text-slate-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search campaign, business or ID"
              className="h-11 min-w-0 flex-1 px-3 outline-none"
            />
            <button
              type="submit"
              className="bg-slate-950 px-5 text-sm font-semibold text-white"
            >
              Search
            </button>
          </form>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-xl border border-slate-300 bg-white px-4"
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {label(item)}
              </option>
            ))}
          </select>

          <p className="self-center text-sm font-bold text-slate-500">
            {pagination.total} campaigns
          </p>
        </div>
      </div>

      <div className="grid min-h-[520px] gap-3 xl:grid-cols-[350px_minmax(0,1fr)]">
        <div className="space-y-2">
          {loading ? (
            <div className="grid min-h-48 place-items-center rounded-2xl border border-slate-200 bg-white">
              <LoaderCircle className="animate-spin text-blue-600" />
            </div>
          ) : campaigns.length ? (
            campaigns.map((campaign) => (
              <button
                key={campaign.public_id}
                type="button"
                onClick={() => void openCampaign(campaign.public_id)}
                className={`w-full rounded-2xl border bg-white p-5 text-left ${
                  selected?.public_id === campaign.public_id
                    ? "border-indigo-300 bg-indigo-50/40"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900">{campaign.name}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {campaign.business?.name ?? "Business campaign"}
                    </p>
                  </div>
                  <StatusBadge status={campaign.status} />
                </div>

                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-slate-500">
                    {campaign.platforms.map(label).join(", ")}
                  </span>
                  <span className="text-[12px] font-semibold text-slate-800">
                    {money(campaign.total_amount, campaign.currency)}
                  </span>
                </div>
              </button>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Megaphone className="mx-auto text-slate-400" />
              <p className="mt-3 text-sm text-slate-500">
                No campaigns match these filters.
              </p>
            </div>
          )}

          {pagination.last_page > 1 ? (
            <div className="flex justify-between gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.last_page}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>

        <div className="relative min-h-96 rounded-xl border border-slate-200 bg-white p-6 ">
          {loadingDetails ? (
            <div className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-white/80">
              <LoaderCircle className="animate-spin text-blue-600" />
            </div>
          ) : null}

          {!selected ? (
            <div className="grid min-h-96 place-items-center text-center">
              <div>
                <Megaphone className="mx-auto text-slate-300" size={40} />
                <p className="mt-3 font-bold text-slate-500">
                  Select a campaign to review it.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 border-b border-[#edf0f5] pb-4 sm:flex-row sm:justify-between">
                <div>
                  <StatusBadge status={selected.status} />
                  <h2 className="mt-2 text-[20px] font-semibold text-slate-900">
                    {selected.name}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-blue-600">
                    {selected.business?.name}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    {selected.short_description}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Total paid
                  </p>
                  <p className="mt-1 text-[18px] font-semibold text-slate-900">
                    {money(selected.total_amount, selected.currency)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Invoice: {selected.invoice?.status ?? "none"}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Objective", label(selected.objective)],
                  ["Platforms", selected.platforms.map(label).join(", ")],
                  ["Start", date(selected.requested_start_date)],
                  ["End", date(selected.requested_end_date)],
                ].map(([itemLabel, value]) => (
                  <div key={itemLabel} className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      {itemLabel}
                    </p>
                    <p className="mt-2 text-[12px] font-semibold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>

              {selected.media.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {selected.media.map((item) => (
                    <div
                      key={item.public_id}
                      className="overflow-hidden rounded-2xl border border-slate-200"
                    >
                      {item.type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.url}
                          alt={item.name}
                          className="aspect-video w-full object-cover"
                        />
                      ) : (
                        <video
                          src={item.url}
                          controls
                          className="aspect-video w-full object-cover"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="rounded-lg border border-[#e2e5ed] p-4">
                <h3 className="text-[13px] font-semibold text-slate-900">Campaign content</h3>
                <p className="mt-3 text-sm text-[12px] font-semibold text-slate-800">
                  {selected.headline || "No headline"}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-500">
                  {selected.ad_copy || "No advertisement message provided."}
                </p>
                <p className="mt-3 text-xs text-slate-400">
                  Destination: {selected.destination_url || "Not provided"}
                </p>
              </div>

              <div className="rounded-lg border border-[#e2e5ed] p-4">
                <h3 className="text-[13px] font-semibold text-slate-900">Campaign controls</h3>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="sm:col-span-2">
                    <span className="text-[11px] font-medium text-slate-600">
                      Administrator note
                    </span>
                    <textarea
                      value={reviewNote}
                      onChange={(event) => setReviewNote(event.target.value)}
                      rows={2}
                      className="mt-1.5 w-full rounded-lg border border-[#dfe3ec] px-3 py-2 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                    />
                  </label>

                  <label>
                    <span className="text-[11px] font-medium text-slate-600">
                      External campaign ID
                    </span>
                    <input
                      value={externalId}
                      onChange={(event) => setExternalId(event.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                    />
                  </label>

                  <label>
                    <span className="text-[11px] font-medium text-slate-600">
                      Schedule time
                    </span>
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(event) => setScheduledAt(event.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                    />
                  </label>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={working}
                    onClick={() =>
                      void runAction(
                        () =>
                          saveAdminAdvertisingCampaignControls(
                            selected.public_id,
                            {
                              note: reviewNote.trim() || undefined,
                              external_campaign_id:
                                externalId.trim() || undefined,
                              scheduled_at: scheduledAt || undefined,
                            },
                          ),
                        "Campaign controls saved.",
                      )
                    }
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                  >
                    Save controls
                  </button>

                  {selected.status === "under_review" ? (
                    <>
                      <button
                        type="button"
                        disabled={working}
                        onClick={() =>
                          void runAction(
                            () =>
                              approveAdminAdvertisingCampaign(
                                selected.public_id,
                                {
                                  note: reviewNote || undefined,
                                  external_campaign_id: externalId || undefined,
                                },
                              ),
                            "Campaign approved.",
                          )
                        }
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-[11px] font-semibold text-white disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-4" />
                        Approve
                      </button>

                      <button
                        type="button"
                        disabled={working || !reviewNote.trim()}
                        onClick={() =>
                          void runAction(
                            () =>
                              rejectAdminAdvertisingCampaign(
                                selected.public_id,
                                reviewNote.trim(),
                              ),
                            "Campaign rejected.",
                          )
                        }
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3.5 text-[11px] font-semibold text-white disabled:opacity-50"
                      >
                        <XCircle className="size-4" />
                        Reject
                      </button>
                    </>
                  ) : null}

                  {selected.status === "approved" ? (
                    <button
                      type="button"
                      disabled={working || !scheduledAt}
                      onClick={() =>
                        void runAction(
                          () =>
                            scheduleAdminAdvertisingCampaign(
                              selected.public_id,
                              {
                                scheduled_at: scheduledAt,
                                external_campaign_id: externalId || undefined,
                                note: reviewNote || undefined,
                              },
                            ),
                          "Campaign scheduled.",
                        )
                      }
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-[11px] font-semibold text-white disabled:opacity-50"
                    >
                      <Clock3 className="size-4" />
                      Schedule
                    </button>
                  ) : null}

                  {["approved", "scheduled", "paused"].includes(
                    selected.status,
                  ) ? (
                    <button
                      type="button"
                      disabled={working}
                      onClick={() =>
                        void runAction(
                          () =>
                            startAdminAdvertisingCampaign(selected.public_id, {
                              external_campaign_id: externalId || undefined,
                              note: reviewNote || undefined,
                            }),
                          "Campaign started.",
                        )
                      }
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-[11px] font-semibold text-white disabled:opacity-50"
                    >
                      <Play className="size-4" />
                      {selected.status === "paused" ? "Resume" : "Start"}
                    </button>
                  ) : null}

                  {selected.status === "active" ? (
                    <button
                      type="button"
                      disabled={working}
                      onClick={() =>
                        void runAction(
                          () =>
                            pauseAdminAdvertisingCampaign(
                              selected.public_id,
                              reviewNote || undefined,
                            ),
                          "Campaign paused.",
                        )
                      }
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-orange-600 px-3.5 text-[11px] font-semibold text-white disabled:opacity-50"
                    >
                      <Pause className="size-4" />
                      Pause
                    </button>
                  ) : null}

                  {["active", "paused"].includes(selected.status) ? (
                    <button
                      type="button"
                      disabled={working}
                      onClick={() =>
                        void runAction(
                          () =>
                            completeAdminAdvertisingCampaign(
                              selected.public_id,
                              reviewNote || undefined,
                            ),
                          "Campaign completed.",
                        )
                      }
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-950 px-3.5 text-[11px] font-semibold text-white disabled:opacity-50"
                    >
                      <CheckCircle2 className="size-4" />
                      Complete
                    </button>
                  ) : null}
                </div>
              </div>

              {["active", "paused", "completed"].includes(selected.status) ? (
                <form
                  onSubmit={saveMetrics}
                  className="rounded-lg border border-[#e2e5ed] p-4"
                >
                  <div className="flex items-center gap-2">
                    <BarChart3 className="size-5 text-blue-600" />
                    <h3 className="text-[13px] font-semibold text-slate-900">
                      Daily performance
                    </h3>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      ["Date", metricDate, setMetricDate, "date"],
                      ["Impressions", impressions, setImpressions, "number"],
                      ["Reach", reach, setReach, "number"],
                      ["Clicks", clicks, setClicks, "number"],
                      ["Leads", leads, setLeads, "number"],
                      ["Bookings", bookings, setBookings, "number"],
                      ["Phone calls", phoneCalls, setPhoneCalls, "number"],
                      [
                        "WhatsApp messages",
                        whatsappMessages,
                        setWhatsappMessages,
                        "number",
                      ],
                      ["Amount spent", amountSpent, setAmountSpent, "number"],
                    ].map(([fieldLabel, value, setter, type]) => (
                      <label key={fieldLabel as string}>
                        <span className="text-[10px] font-semibold uppercase text-slate-500">
                          {fieldLabel as string}
                        </span>
                        <input
                          type={type as string}
                          min={type === "number" ? "0" : undefined}
                          value={value as string}
                          onChange={(event) =>
                            (
                              setter as React.Dispatch<
                                React.SetStateAction<string>
                              >
                            )(event.target.value)
                          }
                          className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                        />
                      </label>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={working}
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {working ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <BarChart3 className="size-4" />
                    )}
                    Save performance
                  </button>
                </form>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
