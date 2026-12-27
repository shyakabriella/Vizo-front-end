"use client";

import { AdminCommerceActivation } from "@/features/commerce/admin-activation";
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe2,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getAdminBusiness,
  getAdminBusinessError,
  getAdminBusinesses,
  reactivateAdminBusiness,
  suspendAdminBusiness,
} from "@/services/admin-business.service";
import type {
  AdminBusiness,
  AdminBusinessFilters,
} from "@/types/admin-business";

const statuses: Array<{
  label: string;
  value: AdminBusinessFilters["status"];
}> = [
  {
    label: "All businesses",
    value: "",
  },
  {
    label: "Published",
    value: "published",
  },
  {
    label: "Draft",
    value: "draft",
  },
  {
    label: "Suspended",
    value: "suspended",
  },
];

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function formatDate(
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
      timeStyle: "short",
    },
  ).format(parsed);
}

function StatusBadge({
  status,
}: {
  status: AdminBusiness["status"];
}) {
  const style = {
    published:
      "bg-emerald-50 text-emerald-600",
    draft:
      "bg-amber-50 text-amber-600",
    suspended:
      "bg-red-50 text-red-600",
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold ${style}`}
    >
      <span
        className={`size-1.5 rounded-full ${
          status ===
          "published"
            ? "bg-emerald-500"
            : status ===
                "suspended"
              ? "bg-red-500"
              : "bg-amber-500"
        }`}
      />

      {status
        .charAt(0)
        .toUpperCase() +
        status.slice(1)}
    </span>
  );
}

function BusinessIcon() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
      <Building2
        size={16}
        strokeWidth={1.8}
      />
    </span>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="border-b border-[#edf0f5] py-3 last:border-b-0">
      <div className="flex items-start gap-3">
        <Icon
          size={14}
          className="mt-0.5 shrink-0 text-slate-400"
        />

        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
            {label}
          </p>

          <p className="mt-1 break-words text-[12px] font-medium text-slate-700">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function BusinessDetailsModal({
  business,
  loading,
  onClose,
  onAction,
}: {
  business: AdminBusiness | null;
  loading: boolean;
  onClose: () => void;
  onAction: (
    business: AdminBusiness,
  ) => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-[760px] overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-[#e5e8ef] px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-500">
              Business account
            </p>

            <h2 className="mt-1 text-[18px] font-semibold text-slate-900">
              Business information
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>

        {loading ||
        !business ? (
          <div className="grid min-h-[390px] place-items-center">
            <Loader2
              size={24}
              className="animate-spin text-indigo-500"
            />
          </div>
        ) : (
          <>
            <div className="px-5 py-4">
              <div className="flex items-start gap-3 border-b border-[#edf0f5] pb-4">
                <BusinessIcon />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[16px] font-semibold text-slate-900">
                      {
                        business.name
                      }
                    </h3>

                    <StatusBadge
                      status={
                        business.status
                      }
                    />
                  </div>

                  <p className="mt-1 text-[11px] text-slate-400">
                    {
                      business.public_id
                    }
                  </p>

                  {business.description ? (
                    <p className="mt-2 line-clamp-2 max-w-2xl text-[12px] leading-5 text-slate-500">
                      {
                        business.description
                      }
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-x-6 sm:grid-cols-2">
                <DetailRow
                  icon={Building2}
                  label="Business type"
                  value={
                    business.type
                      ?.name ||
                    "Not assigned"
                  }
                />

                <DetailRow
                  icon={Mail}
                  label="Owner"
                  value={
                    business.owner
                      ?.name ||
                    "Not available"
                  }
                />

                <DetailRow
                  icon={Mail}
                  label="Owner email"
                  value={
                    business.owner
                      ?.email ||
                    "Not available"
                  }
                />

                <DetailRow
                  icon={Mail}
                  label="Business email"
                  value={
                    business.email ||
                    "Not provided"
                  }
                />

                <DetailRow
                  icon={Phone}
                  label="Phone"
                  value={
                    business.phone ||
                    "Not provided"
                  }
                />

                <DetailRow
                  icon={Globe2}
                  label="Website"
                  value={
                    business.website ||
                    "Not provided"
                  }
                />

                <DetailRow
                  icon={Globe2}
                  label="Publication"
                  value={
                    business
                      .publication
                      ?.status ||
                    "Not configured"
                  }
                />

                <DetailRow
                  icon={Building2}
                  label="Subscription"
                  value={
                    business
                      .subscription
                      ?.plan ||
                    "No active plan"
                  }
                />

                <DetailRow
                  icon={CalendarDays}
                  label="Created"
                  value={formatDate(
                    business.created_at,
                  )}
                />

                <DetailRow
                  icon={CalendarDays}
                  label="Published"
                  value={formatDate(
                    business.published_at,
                  )}
                />
              </div>
            </div>

            <AdminCommerceActivation key={business.public_id} business={business.public_id} />
            <div className="flex items-center justify-between border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
              <p className="text-[11px] text-slate-400">
                {
                  business.currency
                }{" "}
                ·{" "}
                {
                  business.timezone
                }
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAction(
                      business,
                    )
                  }
                  className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[12px] font-semibold ${
                    business.status ===
                    "suspended"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-red-50 text-red-600 hover:bg-red-100"
                  }`}
                >
                  {business.status ===
                  "suspended" ? (
                    <RotateCcw
                      size={14}
                    />
                  ) : (
                    <ShieldAlert
                      size={14}
                    />
                  )}

                  {business.status ===
                  "suspended"
                    ? "Reactivate"
                    : "Suspend"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminBusinessesPage() {
  const [
    businesses,
    setBusinesses,
  ] =
    useState<
      AdminBusiness[]
    >([]);

  const [
    pagination,
    setPagination,
  ] =
    useState<Pagination>({
      current_page: 1,
      last_page: 1,
      per_page: 15,
      total: 0,
    });

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    status,
    setStatus,
  ] =
    useState<
      AdminBusinessFilters["status"]
    >("");

  const [
    filters,
    setFilters,
  ] =
    useState<AdminBusinessFilters>({
      page: 1,
      per_page: 15,
    });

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

  const [
    success,
    setSuccess,
  ] = useState("");

  const [
    selectedBusiness,
    setSelectedBusiness,
  ] =
    useState<AdminBusiness | null>(
      null,
    );

  const [
    detailsOpen,
    setDetailsOpen,
  ] = useState(false);

  const [
    detailsLoading,
    setDetailsLoading,
  ] = useState(false);

  const [
    confirmBusiness,
    setConfirmBusiness,
  ] =
    useState<AdminBusiness | null>(
      null,
    );

  const [
    actionLoading,
    setActionLoading,
  ] = useState(false);

  const loadBusinesses =
    useCallback(
      async (
        currentFilters: AdminBusinessFilters,
        refresh = false,
      ) => {
        try {
          if (refresh) {
            setRefreshing(
              true,
            );
          } else {
            setLoading(true);
          }

          setError("");

          const result =
            await getAdminBusinesses(
              currentFilters,
            );

          setBusinesses(
            result.businesses,
          );

          setPagination(
            result.pagination,
          );
        } catch (
          requestError
        ) {
          setError(
            getAdminBusinessError(
              requestError,
              "Unable to load businesses.",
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
    const timer =
      window.setTimeout(
        () => {
          void loadBusinesses(
            filters,
          );
        },
        0,
      );

    return () => {
      window.clearTimeout(
        timer,
      );
    };
  }, [
    filters,
    loadBusinesses,
  ]);

  function submitSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setFilters(
      (current) => ({
        ...current,
        search:
          search.trim() ||
          undefined,
        status:
          status ||
          undefined,
        page: 1,
      }),
    );
  }

  function changeStatus(
    nextStatus: AdminBusinessFilters["status"],
  ) {
    setStatus(nextStatus);

    setFilters(
      (current) => ({
        ...current,
        search:
          search.trim() ||
          undefined,
        status:
          nextStatus ||
          undefined,
        page: 1,
      }),
    );
  }

  function changePage(
    page: number,
  ) {
    if (
      page < 1 ||
      page >
        pagination.last_page ||
      page ===
        pagination.current_page
    ) {
      return;
    }

    setFilters(
      (current) => ({
        ...current,
        page,
      }),
    );
  }

  async function openDetails(
    publicId: string,
  ) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setSelectedBusiness(
      null,
    );

    try {
      const business =
        await getAdminBusiness(
          publicId,
        );

      setSelectedBusiness(
        business,
      );
    } catch (
      requestError
    ) {
      setDetailsOpen(false);

      setError(
        getAdminBusinessError(
          requestError,
          "Unable to load business information.",
        ),
      );
    } finally {
      setDetailsLoading(
        false,
      );
    }
  }

  async function updateStatus() {
    if (!confirmBusiness) {
      return;
    }

    const business =
      confirmBusiness;

    try {
      setActionLoading(
        true,
      );

      setError("");
      setSuccess("");

      if (
        business.status ===
        "suspended"
      ) {
        await reactivateAdminBusiness(
          business.public_id,
        );

        setSuccess(
          `${business.name} was reactivated successfully.`,
        );
      } else {
        await suspendAdminBusiness(
          business.public_id,
        );

        setSuccess(
          `${business.name} was suspended successfully.`,
        );
      }

      setConfirmBusiness(
        null,
      );

      await loadBusinesses(
        filters,
        true,
      );

      if (
        detailsOpen &&
        selectedBusiness
          ?.public_id ===
          business.public_id
      ) {
        const refreshed =
          await getAdminBusiness(
            business.public_id,
          );

        setSelectedBusiness(
          refreshed,
        );
      }
    } catch (
      requestError
    ) {
      setError(
        getAdminBusinessError(
          requestError,
          "Unable to update the business.",
        ),
      );

      setConfirmBusiness(
        null,
      );
    } finally {
      setActionLoading(
        false,
      );
    }
  }

  return (
    <main className="px-6 py-7 sm:px-8">
      <div className="mx-auto w-full max-w-[1500px]">
        {/* HEADER */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
              Business management
            </p>

            <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
              Vizo businesses
            </h1>

            <p className="mt-1.5 text-[13px] text-slate-500">
              Review registered businesses, publication status and account access.
            </p>
          </div>

          <button
            type="button"
            disabled={
              refreshing
            }
            onClick={() =>
              void loadBusinesses(
                filters,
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

            Refresh
          </button>
        </div>

        {/* SUCCESS */}
        {success ? (
          <div className="fixed right-5 top-24 z-[120] flex max-w-sm items-start gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 shadow-lg">
            <p className="flex-1 text-[12px] text-slate-700">
              {success}
            </p>

            <button
              type="button"
              onClick={() =>
                setSuccess("")
              }
              className="text-slate-400 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
            {error}
          </div>
        ) : null}

        {/* SUMMARY */}
        <section className="mt-6 grid grid-cols-2 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white sm:grid-cols-4">
          {[
            {
              label:
                "Total businesses",
              value:
                pagination.total,
            },
            {
              label:
                "Published",
              value:
                businesses.filter(
                  (business) =>
                    business.status ===
                    "published",
                ).length,
            },
            {
              label:
                "Draft",
              value:
                businesses.filter(
                  (business) =>
                    business.status ===
                    "draft",
                ).length,
            },
            {
              label:
                "Suspended",
              value:
                businesses.filter(
                  (business) =>
                    business.status ===
                    "suspended",
                ).length,
            },
          ].map(
            (
              item,
              index,
            ) => (
              <div
                key={
                  item.label
                }
                className={`px-5 py-3.5 ${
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

                <p className="mt-1 text-[20px] font-semibold text-slate-900">
                  {item.value.toLocaleString()}
                </p>
              </div>
            ),
          )}
        </section>

        {/* SEARCH / FILTER */}
        <section className="mt-4 rounded-xl border border-[#e2e5ed] bg-white p-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              onSubmit={
                submitSearch
              }
              className="relative w-full max-w-[600px]"
            >
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(
                  event,
                ) =>
                  setSearch(
                    event
                      .target
                      .value,
                  )
                }
                placeholder="Search business, owner email or business ID"
                className="h-10 w-full rounded-lg border border-[#dfe3ec] bg-white pl-10 pr-4 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
              />
            </form>

            <div className="flex flex-wrap gap-1.5">
              {statuses.map(
                (item) => {
                  const active =
                    status ===
                    item.value;

                  return (
                    <button
                      key={
                        item.label
                      }
                      type="button"
                      onClick={() =>
                        changeStatus(
                          item.value,
                        )
                      }
                      className={`h-9 rounded-lg px-3 text-[11px] font-semibold transition ${
                        active
                          ? "bg-indigo-500 text-white"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      {
                        item.label
                      }
                    </button>
                  );
                },
              )}
            </div>
          </div>
        </section>

        {/* BUSINESS TABLE */}
        <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">
                Businesses
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Registered platform businesses
              </p>
            </div>

            <div className="text-right">
              <p className="text-[12px] font-medium text-slate-600">
                {pagination.total.toLocaleString()}{" "}
                businesses
              </p>

              <p className="mt-0.5 text-[10px] text-slate-400">
                Page{" "}
                {
                  pagination.current_page
                }{" "}
                of{" "}
                {
                  pagination.last_page
                }
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid min-h-[300px] place-items-center">
              <div className="text-center">
                <Loader2
                  size={23}
                  className="mx-auto animate-spin text-indigo-500"
                />

                <p className="mt-3 text-[12px] text-slate-500">
                  Loading businesses...
                </p>
              </div>
            </div>
          ) : businesses.length ===
            0 ? (
            <div className="px-6 py-12 text-center">
              <Building2
                size={24}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 text-[14px] font-semibold text-slate-800">
                No businesses found
              </p>

              <p className="mt-1 text-[12px] text-slate-400">
                No businesses match the current filters.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[980px]">
                  <thead className="bg-slate-50/70">
                    <tr>
                      {[
                        "Business",
                        "Owner",
                        "Type",
                        "Status",
                        "Subscription",
                        "Actions",
                      ].map(
                        (
                          heading,
                        ) => (
                          <th
                            key={
                              heading
                            }
                            className={`px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 ${
                              heading ===
                              "Actions"
                                ? "text-right"
                                : ""
                            }`}
                          >
                            {
                              heading
                            }
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#edf0f5]">
                    {businesses.map(
                      (
                        business,
                      ) => (
                        <tr
                          key={
                            business.public_id
                          }
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <BusinessIcon />

                              <div className="min-w-0">
                                <p className="max-w-[260px] truncate text-[13px] font-semibold text-slate-900">
                                  {
                                    business.name
                                  }
                                </p>

                                <p className="mt-0.5 truncate text-[10px] text-slate-400">
                                  {
                                    business.public_id
                                  }
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <p className="max-w-[220px] truncate text-[12px] font-medium text-slate-700">
                              {business
                                .owner
                                ?.name ||
                                "—"}
                            </p>

                            <p className="mt-0.5 max-w-[220px] truncate text-[10px] text-slate-400">
                              {business
                                .owner
                                ?.email ||
                                ""}
                            </p>
                          </td>

                          <td className="px-4 py-3 text-[12px] text-slate-600">
                            {business.type
                              ?.name ||
                              "—"}
                          </td>

                          <td className="px-4 py-3">
                            <StatusBadge
                              status={
                                business.status
                              }
                            />
                          </td>

                          <td className="px-4 py-3">
                            <p className="text-[12px] font-medium text-slate-700">
                              {business
                                .subscription
                                ?.plan ||
                                "No plan"}
                            </p>

                            <p className="mt-0.5 text-[10px] capitalize text-slate-400">
                              {business
                                .subscription
                                ?.status ||
                                "—"}
                            </p>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  void openDetails(
                                    business.public_id,
                                  )
                                }
                                className="grid size-8 place-items-center rounded-md text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                              >
                                <Eye
                                  size={
                                    14
                                  }
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmBusiness(
                                    business,
                                  )
                                }
                                className={`grid size-8 place-items-center rounded-md transition ${
                                  business.status ===
                                  "suspended"
                                    ? "text-emerald-600 hover:bg-emerald-50"
                                    : "text-slate-400 hover:bg-red-50 hover:text-red-600"
                                }`}
                              >
                                {business.status ===
                                "suspended" ? (
                                  <RotateCcw
                                    size={
                                      14
                                    }
                                  />
                                ) : (
                                  <ShieldAlert
                                    size={
                                      14
                                    }
                                  />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>

              {/* MOBILE */}
              <div className="divide-y divide-[#edf0f5] md:hidden">
                {businesses.map(
                  (
                    business,
                  ) => (
                    <article
                      key={
                        business.public_id
                      }
                      className="p-4"
                    >
                      <div className="flex items-start gap-3">
                        <BusinessIcon />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-slate-900">
                            {
                              business.name
                            }
                          </p>

                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {business.type
                              ?.name ||
                              "No type"}
                          </p>
                        </div>

                        <StatusBadge
                          status={
                            business.status
                          }
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
                        <div>
                          <p className="text-slate-400">
                            Owner
                          </p>

                          <p className="mt-0.5 truncate font-medium text-slate-700">
                            {business
                              .owner
                              ?.name ||
                              "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-slate-400">
                            Plan
                          </p>

                          <p className="mt-0.5 truncate font-medium text-slate-700">
                            {business
                              .subscription
                              ?.plan ||
                              "No plan"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end gap-1 border-t border-[#edf0f5] pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            void openDetails(
                              business.public_id,
                            )
                          }
                          className="grid size-8 place-items-center rounded-md text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Eye
                            size={
                              14
                            }
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmBusiness(
                              business,
                            )
                          }
                          className="grid size-8 place-items-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          {business.status ===
                          "suspended" ? (
                            <RotateCcw
                              size={
                                14
                              }
                            />
                          ) : (
                            <ShieldAlert
                              size={
                                14
                              }
                            />
                          )}
                        </button>
                      </div>
                    </article>
                  ),
                )}
              </div>
            </>
          )}
        </section>

        {/* PAGINATION */}
        {pagination.last_page >
        1 ? (
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={
                pagination.current_page <=
                1
              }
              onClick={() =>
                changePage(
                  pagination.current_page -
                    1,
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:opacity-40"
            >
              <ChevronLeft
                size={13}
              />
              Previous
            </button>

            <span className="grid min-w-9 place-items-center rounded-lg bg-indigo-500 px-3 py-2 text-[11px] font-semibold text-white">
              {
                pagination.current_page
              }
            </span>

            <button
              type="button"
              disabled={
                pagination.current_page >=
                pagination.last_page
              }
              onClick={() =>
                changePage(
                  pagination.current_page +
                    1,
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:opacity-40"
            >
              Next
              <ChevronRight
                size={13}
              />
            </button>
          </div>
        ) : null}
      </div>

      {detailsOpen ? (
        <BusinessDetailsModal
          business={
            selectedBusiness
          }
          loading={
            detailsLoading
          }
          onClose={() => {
            setDetailsOpen(false);
            setSelectedBusiness(
              null,
            );
          }}
          onAction={(
            business,
          ) =>
            setConfirmBusiness(
              business,
            )
          }
        />
      ) : null}

      {/* CONFIRM ACTION */}
      {confirmBusiness ? (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[420px] overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="px-5 py-5">
              <div
                className={`grid size-9 place-items-center rounded-lg ${
                  confirmBusiness.status ===
                  "suspended"
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-red-50 text-red-600"
                }`}
              >
                {confirmBusiness.status ===
                "suspended" ? (
                  <RotateCcw
                    size={17}
                  />
                ) : (
                  <ShieldAlert
                    size={17}
                  />
                )}
              </div>

              <h2 className="mt-4 text-[17px] font-semibold text-slate-900">
                {confirmBusiness.status ===
                "suspended"
                  ? "Reactivate this business?"
                  : "Suspend this business?"}
              </h2>

              <p className="mt-2 text-[12px] leading-5 text-slate-500">
                {confirmBusiness.status ===
                "suspended"
                  ? `${confirmBusiness.name} will return to draft status and can be managed again.`
                  : `${confirmBusiness.name} will lose active platform publication access until reactivated.`}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
              <button
                type="button"
                disabled={
                  actionLoading
                }
                onClick={() =>
                  setConfirmBusiness(
                    null,
                  )
                }
                className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  actionLoading
                }
                onClick={() =>
                  void updateStatus()
                }
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[12px] font-semibold text-white disabled:opacity-60 ${
                  confirmBusiness.status ===
                  "suspended"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {actionLoading ? (
                  <Loader2
                    size={13}
                    className="animate-spin"
                  />
                ) : null}

                {confirmBusiness.status ===
                "suspended"
                  ? "Reactivate"
                  : "Suspend"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
