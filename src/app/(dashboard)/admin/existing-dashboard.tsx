"use client";

import {
  Building2,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  api,
  getApiErrorMessage,
} from "@/lib/api";

interface AdminStatistics {
  users: {
    total: number;
    active: number;
    suspended: number;
  };

  businesses: {
    total: number;
    draft: number;
    published: number;
    suspended: number;
  };

  subscriptions: {
    total: number;
    trialing: number;
    active: number;
    cancelled: number;
  };

  billing: {
    invoices: number;
    payment_transactions: number;
    successful_payments: number;
  };
}

interface AdminDashboardResponse {
  success: boolean;

  data: {
    statistics: AdminStatistics;
  };
}

const emptyStatistics: AdminStatistics = {
  users: {
    total: 0,
    active: 0,
    suspended: 0,
  },

  businesses: {
    total: 0,
    draft: 0,
    published: 0,
    suspended: 0,
  },

  subscriptions: {
    total: 0,
    trialing: 0,
    active: 0,
    cancelled: 0,
  },

  billing: {
    invoices: 0,
    payment_transactions: 0,
    successful_payments: 0,
  },
};

function percentage(
  value: number,
  total: number,
): number {
  if (total <= 0) {
    return 0;
  }

  return Math.min(
    100,
    Math.round(
      (value / total) * 100,
    ),
  );
}

function ProgressRow({
  label,
  value,
  total,
}: {
  label: string;
  value: number;
  total: number;
}) {
  const width =
    percentage(
      value,
      total,
    );

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-[12px] font-medium text-slate-600">
          {label}
        </span>

        <span className="text-[12px] font-semibold text-slate-900">
          {value.toLocaleString()}
        </span>
      </div>

      <div className="mt-2 h-[7px] overflow-hidden rounded-full bg-[#edf0f5]">
        <div
          className="h-full rounded-full bg-[#686cf1]"
          style={{
            width: `${width}%`,
          }}
        />
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const [
    statistics,
    setStatistics,
  ] =
    useState<AdminStatistics>(
      emptyStatistics,
    );

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const loadStatistics =
    useCallback(
      async (
        refresh = false,
      ) => {
        try {
          if (refresh) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const response =
            await api.get<AdminDashboardResponse>(
              "/admin/dashboard",
            );

          setStatistics(
            response.data.data
              .statistics,
          );
        } catch (
          requestError
        ) {
          setError(
            getApiErrorMessage(
              requestError,
              "Administration statistics could not be loaded.",
            ),
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [],
    );

  useEffect(() => {
    const initialLoad =
      window.setTimeout(
        () => {
          void loadStatistics();
        },
        0,
      );

    return () => {
      window.clearTimeout(
        initialLoad,
      );
    };
  }, [loadStatistics]);

  if (loading) {
    return (
      <div className="grid min-h-[500px] place-items-center">
        <div className="text-center">
          <LoaderCircle
            size={27}
            className="mx-auto animate-spin text-indigo-500"
          />

          <p className="mt-3 text-[12px] text-slate-500">
            Loading administration...
          </p>
        </div>
      </div>
    );
  }

  const summary = [
    {
      label: "Users",
      value:
        statistics.users.total,
      description:
        "Platform accounts",
      dot: "bg-[#6267ef]",
      href: "/admin/users",
    },

    {
      label: "Businesses",
      value:
        statistics.businesses
          .total,
      description:
        "Business profiles",
      dot: "bg-[#ff9800]",
      href: "/admin/businesses",
    },

    {
      label: "Published",
      value:
        statistics.businesses
          .published,
      description:
        "Live profiles",
      dot: "bg-[#16b891]",
      href: "/admin/businesses",
    },

    {
      label: "Subscriptions",
      value:
        statistics.subscriptions
          .active,
      description:
        "Active plans",
      dot: "bg-[#8b5cf6]",
      href: "/admin/billing",
    },

    {
      label: "Invoices",
      value:
        statistics.billing
          .invoices,
      description:
        "Billing records",
      dot: "bg-[#16b7cf]",
      href: "/admin/billing",
    },

    {
      label: "Payments",
      value:
        statistics.billing
          .successful_payments,
      description:
        "Successful payments",
      dot: "bg-[#f43f6e]",
      href: "/admin/billing",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-7 sm:px-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#686cf1]">
            Platform administration
          </p>

          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
            Administration overview
          </h1>

          <p className="mt-1.5 text-[13px] leading-5 text-slate-500">
            A simple overview of users,
            businesses, subscriptions and
            billing activity across Vizo.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() =>
            void loadStatistics(
              true,
            )
          }
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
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
      </div>

      {error ? (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          {error}
        </div>
      ) : null}

      {/* PLATFORM SUMMARY */}
      <section className="mt-6 overflow-hidden rounded-xl border border-[#e0e4ec] bg-white">
        <div className="border-b border-[#e8ebf1] px-5 py-4">
          <h2 className="text-[13px] font-semibold text-slate-900">
            Platform summary
          </h2>

          <p className="mt-1 text-[11px] text-slate-400">
            Main platform and business
            activity statistics.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {summary.map(
            (
              item,
              index,
            ) => (
              <Link
                key={item.label}
                href={item.href}
                className={`min-w-0 px-5 py-4 transition hover:bg-[#fafbfe] ${
                  index > 0
                    ? "border-l border-[#e8ebf1]"
                    : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`size-[7px] rounded-full ${item.dot}`}
                  />

                  <span className="truncate text-[11px] font-medium text-slate-400">
                    {item.label}
                  </span>
                </div>

                <p className="mt-3 text-[21px] font-semibold tracking-[-0.02em] text-slate-900">
                  {item.value.toLocaleString()}
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  {item.description}
                </p>
              </Link>
            ),
          )}
        </div>
      </section>

      {/* MAIN ADMIN ANALYSIS */}
      <section className="mt-5 grid gap-5 xl:grid-cols-3">
        {/* USERS */}
        <div className="flex min-h-[285px] flex-col rounded-xl border border-[#e0e4ec] bg-white p-5">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-[#686cf1]">
              <Users
                size={17}
                strokeWidth={1.8}
              />
            </div>

            <div>
              <h2 className="text-[13px] font-semibold text-slate-900">
                User health
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Account activity across
                Vizo.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <ProgressRow
              label="Active users"
              value={
                statistics.users.active
              }
              total={
                statistics.users.total
              }
            />

            <ProgressRow
              label="Suspended users"
              value={
                statistics.users
                  .suspended
              }
              total={
                statistics.users.total
              }
            />
          </div>

          <Link
            href="/admin/users"
            className="mt-auto pt-5 text-[11px] font-semibold text-[#6267ef] hover:text-indigo-700"
          >
            Manage users →
          </Link>
        </div>

        {/* BUSINESSES */}
        <div className="flex min-h-[285px] flex-col rounded-xl border border-[#e0e4ec] bg-white p-5">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-500">
              <Building2
                size={17}
                strokeWidth={1.8}
              />
            </div>

            <div>
              <h2 className="text-[13px] font-semibold text-slate-900">
                Business status
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Profiles managed by the
                platform.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <ProgressRow
              label="Published"
              value={
                statistics.businesses
                  .published
              }
              total={
                statistics.businesses
                  .total
              }
            />

            <ProgressRow
              label="Draft"
              value={
                statistics.businesses
                  .draft
              }
              total={
                statistics.businesses
                  .total
              }
            />

            <ProgressRow
              label="Suspended"
              value={
                statistics.businesses
                  .suspended
              }
              total={
                statistics.businesses
                  .total
              }
            />
          </div>

          <Link
            href="/admin/businesses"
            className="mt-auto pt-5 text-[11px] font-semibold text-[#6267ef] hover:text-indigo-700"
          >
            Review businesses →
          </Link>
        </div>

        {/* REVENUE */}
        <div className="flex min-h-[285px] flex-col rounded-xl border border-[#e0e4ec] bg-white p-5">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-500">
              <CreditCard
                size={17}
                strokeWidth={1.8}
              />
            </div>

            <div>
              <h2 className="text-[13px] font-semibold text-slate-900">
                Revenue & subscriptions
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Subscription and payment
                activity.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <ProgressRow
              label="Active subscriptions"
              value={
                statistics.subscriptions
                  .active
              }
              total={
                statistics.subscriptions
                  .total
              }
            />

            <ProgressRow
              label="Trialing"
              value={
                statistics.subscriptions
                  .trialing
              }
              total={
                statistics.subscriptions
                  .total
              }
            />

            <ProgressRow
              label="Cancelled"
              value={
                statistics.subscriptions
                  .cancelled
              }
              total={
                statistics.subscriptions
                  .total
              }
            />
          </div>

          <div className="mt-5 grid grid-cols-2 border-t border-[#edf0f5] pt-4">
            <div>
              <p className="text-[10px] text-slate-400">
                Transactions
              </p>

              <p className="mt-1 text-[15px] font-semibold text-slate-900">
                {statistics.billing.payment_transactions.toLocaleString()}
              </p>
            </div>

            <div className="border-l border-[#edf0f5] pl-4">
              <p className="text-[10px] text-slate-400">
                Successful
              </p>

              <p className="mt-1 text-[15px] font-semibold text-slate-900">
                {statistics.billing.successful_payments.toLocaleString()}
              </p>
            </div>
          </div>

          <Link
            href="/admin/billing"
            className="mt-auto pt-5 text-[11px] font-semibold text-[#6267ef] hover:text-indigo-700"
          >
            View billing →
          </Link>
        </div>
      </section>
    </div>
  );
}
