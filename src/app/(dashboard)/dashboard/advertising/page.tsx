"use client";

import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Eye,
  LoaderCircle,
  Megaphone,
  MessageCircle,
  MousePointerClick,
  Phone,
  Plus,
  RefreshCw,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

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

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  submitted: "bg-blue-50 text-blue-700",
  payment_pending: "bg-amber-50 text-amber-700",
  under_review: "bg-violet-50 text-violet-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-rose-50 text-rose-700",
  scheduled: "bg-indigo-50 text-indigo-700",
  active: "bg-emerald-50 text-emerald-700",
  paused: "bg-orange-50 text-orange-700",
  completed: "bg-blue-50 text-blue-700",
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

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(parsed);
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-black ${
        statusColors[status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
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
  return metrics.reduce((sum, metric) => sum + Number(metric[field] || 0), 0);
}

export default function AdvertisingPage() {
  const {
    selectedBusiness,
    selectedBusinessId,
    isLoading: businessLoading,
  } = useBusinessWorkspace();

  const [campaigns, setCampaigns] = useState<AdvertisingCampaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] =
    useState<AdvertisingCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState("");

  const loadCampaigns = useCallback(async () => {
    if (!selectedBusinessId) {
      setCampaigns([]);
      setSelectedCampaign(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await getAdvertisingCampaigns(selectedBusinessId, {
        per_page: 50,
      });

      setCampaigns(result.campaigns);

      if (result.campaigns.length) {
        const campaign = await getAdvertisingCampaign(
          selectedBusinessId,
          result.campaigns[0].public_id,
        );

        setSelectedCampaign(campaign);
      } else {
        setSelectedCampaign(null);
      }
    } catch (requestError) {
      setError(
        getAdvertisingError(
          requestError,
          "Unable to load advertising campaigns.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  async function selectCampaign(campaignId: string) {
    if (!selectedBusinessId) return;

    try {
      setLoadingDetails(true);
      setError("");

      setSelectedCampaign(
        await getAdvertisingCampaign(selectedBusinessId, campaignId),
      );
    } catch (requestError) {
      setError(
        getAdvertisingError(requestError, "Unable to load campaign details."),
      );
    } finally {
      setLoadingDetails(false);
    }
  }

  const summary = useMemo(() => {
    const active = campaigns.filter(
      (campaign) => campaign.status === "active",
    ).length;

    const pending = campaigns.filter((campaign) =>
      ["payment_pending", "under_review", "approved", "scheduled"].includes(
        campaign.status,
      ),
    ).length;

    const totalBudget = campaigns.reduce(
      (sum, campaign) => sum + Number(campaign.advertising_budget || 0),
      0,
    );

    return {
      total: campaigns.length,
      active,
      pending,
      totalBudget,
    };
  }, [campaigns]);

  const metrics = selectedCampaign?.metrics ?? [];

  const performanceCards = [
    {
      label: "Impressions",
      value: total(metrics, "impressions").toLocaleString(),
      icon: Eye,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Reach",
      value: total(metrics, "reach").toLocaleString(),
      icon: Users,
      color: "bg-violet-50 text-violet-700",
    },
    {
      label: "Clicks",
      value: total(metrics, "clicks").toLocaleString(),
      icon: MousePointerClick,
      color: "bg-cyan-50 text-cyan-700",
    },
    {
      label: "Bookings",
      value: total(metrics, "bookings").toLocaleString(),
      icon: CalendarDays,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "WhatsApp",
      value: total(metrics, "whatsapp_messages").toLocaleString(),
      icon: MessageCircle,
      color: "bg-green-50 text-green-700",
    },
    {
      label: "Calls",
      value: total(metrics, "phone_calls").toLocaleString(),
      icon: Phone,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  if (businessLoading || loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="text-center text-slate-500">
          <LoaderCircle
            className="mx-auto animate-spin text-blue-600"
            size={34}
          />
          <p className="mt-3 text-sm font-semibold">
            Loading advertising campaigns...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Megaphone className="mx-auto text-slate-400" size={34} />
        <h1 className="mt-4 text-xl font-black text-slate-950">
          Select a business
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Select or create a business before managing advertising campaigns.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.18em] text-blue-600">
            Managed advertising
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Advertising campaigns
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Request professionally managed campaigns and monitor your reach,
            engagement, leads and bookings.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadCampaigns()}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-black text-slate-700 hover:border-blue-300 hover:text-blue-700"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>

          <Link
            href="/dashboard/advertising/create"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-black text-white hover:bg-blue-700"
          >
            <Plus className="size-4" />
            New campaign
          </Link>
        </div>
      </div>

      {error ? (
        <div className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="size-5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "All campaigns",
            value: summary.total,
            detail: "Campaign requests",
            icon: Megaphone,
            color: "bg-blue-50 text-blue-700",
          },
          {
            label: "Active campaigns",
            value: summary.active,
            detail: "Currently running",
            icon: CheckCircle2,
            color: "bg-emerald-50 text-emerald-700",
          },
          {
            label: "In preparation",
            value: summary.pending,
            detail: "Payment, review or scheduling",
            icon: Target,
            color: "bg-violet-50 text-violet-700",
          },
          {
            label: "Advertising budget",
            value: money(summary.totalBudget, selectedBusiness.currency),
            detail: "Across all campaigns",
            icon: CircleDollarSign,
            color: "bg-amber-50 text-amber-700",
          },
        ].map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div
                className={`grid size-11 place-items-center rounded-xl ${card.color}`}
              >
                <Icon className="size-5" />
              </div>
              <p className="mt-4 text-sm font-bold text-slate-500">
                {card.label}
              </p>
              <p className="mt-1 text-2xl font-black text-slate-950">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{card.detail}</p>
            </div>
          );
        })}
      </div>

      {!campaigns.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Megaphone className="mx-auto text-blue-600" size={42} />
          <h2 className="mt-4 text-xl font-black text-slate-950">
            Start your first campaign
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
            Tell Vizo what you want to promote, choose your audience and budget,
            and submit the campaign for review.
          </p>
          <Link
            href="/dashboard/advertising/create"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-black text-white"
          >
            <Plus className="size-4" />
            Create campaign
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <div className="space-y-3">
            {campaigns.map((campaign) => (
              <button
                key={campaign.public_id}
                type="button"
                onClick={() => void selectCampaign(campaign.public_id)}
                className={`w-full rounded-2xl border bg-white p-5 text-left transition ${
                  selectedCampaign?.public_id === campaign.public_id
                    ? "border-blue-500 ring-2 ring-blue-100"
                    : "border-slate-200 hover:border-blue-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-black text-slate-950">
                      {campaign.name}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {label(campaign.objective)}
                    </p>
                  </div>
                  <StatusBadge status={campaign.status} />
                </div>

                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-slate-500">
                    {campaign.platforms.map(label).join(", ")}
                  </span>
                  <span className="font-black text-slate-900">
                    {money(campaign.advertising_budget, campaign.currency)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            {loadingDetails ? (
              <div className="absolute inset-0 z-10 grid place-items-center rounded-3xl bg-white/80">
                <LoaderCircle className="animate-spin text-blue-600" />
              </div>
            ) : null}

            {selectedCampaign ? (
              <div className="space-y-7">
                <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <StatusBadge status={selectedCampaign.status} />
                    <h2 className="mt-3 text-2xl font-black text-slate-950">
                      {selectedCampaign.name}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {selectedCampaign.short_description}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Total
                    </p>
                    <p className="mt-1 text-xl font-black text-slate-950">
                      {money(
                        selectedCampaign.total_amount,
                        selectedCampaign.currency,
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      Includes{" "}
                      {money(
                        selectedCampaign.management_fee,
                        selectedCampaign.currency,
                      )}{" "}
                      management fee
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Platforms
                    </p>
                    <p className="mt-2 font-black text-slate-900">
                      {selectedCampaign.platforms.map(label).join(", ")}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Campaign dates
                    </p>
                    <p className="mt-2 font-black text-slate-900">
                      {date(selectedCampaign.requested_start_date)}
                    </p>
                    <p className="text-xs text-slate-500">
                      to {date(selectedCampaign.requested_end_date)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Invoice
                    </p>
                    <p className="mt-2 font-black text-slate-900">
                      {selectedCampaign.invoice
                        ? label(selectedCampaign.invoice.status)
                        : "Not created"}
                    </p>
                    {selectedCampaign.status === "payment_pending" ? (
                      <Link
                        href="/dashboard/billing"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-black text-blue-600"
                      >
                        Continue payment
                        <ArrowRight className="size-3" />
                      </Link>
                    ) : null}
                  </div>
                </div>

                <div>
                  <div className="mb-4 flex items-center gap-2">
                    <BarChart3 className="size-5 text-blue-600" />
                    <h3 className="font-black text-slate-950">
                      Campaign performance
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {performanceCards.map((card) => {
                      const Icon = card.icon;

                      return (
                        <div
                          key={card.label}
                          className="rounded-2xl border border-slate-200 p-4"
                        >
                          <div
                            className={`grid size-9 place-items-center rounded-lg ${card.color}`}
                          >
                            <Icon className="size-4" />
                          </div>
                          <p className="mt-3 text-xs font-bold uppercase text-slate-400">
                            {card.label}
                          </p>
                          <p className="mt-1 text-xl font-black text-slate-950">
                            {card.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 rounded-2xl bg-slate-950 p-5 text-white">
                    <p className="text-xs font-bold uppercase text-white/50">
                      Amount spent
                    </p>
                    <p className="mt-1 text-2xl font-black">
                      {money(
                        total(metrics, "amount_spent"),
                        selectedCampaign.currency,
                      )}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-black text-slate-950">
                    Campaign progress
                  </h3>

                  <div className="mt-4 space-y-4">
                    {(selectedCampaign.histories ?? []).map((history) => (
                      <div
                        key={history.id}
                        className="flex gap-3 border-l-2 border-blue-200 pl-4"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900">
                            {label(history.to_status)}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            {history.note || "Campaign status updated."}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {date(history.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedCampaign.review_note ? (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
                    <p className="text-xs font-black uppercase text-blue-700">
                      Vizo review note
                    </p>
                    <p className="mt-2 text-sm leading-6 text-blue-900">
                      {selectedCampaign.review_note}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
