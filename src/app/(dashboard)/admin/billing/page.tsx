"use client";

import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminManualPaymentReviewButton } from "@/components/admin/admin-manual-payment-review";
import { getApiErrorMessage } from "@/lib/api";
import {
  getAdminInvoices,
  getAdminSubscriptions,
  getAdminTransactions,
  getBillingSummary,
} from "@/services/admin-billing.service";
import type {
  AdminInvoice,
  AdminPaymentTransaction,
  AdminSubscription,
  BillingPagination,
  BillingSummary,
} from "@/types/admin-billing";

type BillingTab = "subscriptions" | "invoices" | "transactions";

const emptyPagination: BillingPagination = {
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
};

function money(amount: string | number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "RWF" ? 0 : 2,
  }).format(Number(amount || 0));
}

function dateTime(value?: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function statusClass(status: string) {
  if (["active", "paid", "succeeded"].includes(status)) {
    return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  }

  if (["trialing", "pending", "processing", "open"].includes(status)) {
    return "bg-blue-50 text-blue-700 ring-blue-600/20";
  }

  if (["past_due", "failed", "uncollectible"].includes(status)) {
    return "bg-rose-50 text-rose-700 ring-rose-600/20";
  }

  return "bg-slate-100 text-slate-700 ring-slate-500/20";
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-[10px] font-semibold capitalize ring-1 ring-inset ${statusClass(
        status,
      )}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function Pagination({
  pagination,
  onPageChange,
}: {
  pagination: BillingPagination;
  onPageChange: (page: number) => void;
}) {
  if (pagination.last_page <= 1) return null;

  return (
    <div className="flex flex-col gap-2 border-t border-[#edf0f5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[11px] text-slate-400">
        Page {pagination.current_page} of {pagination.last_page} ·{" "}
        {pagination.total} records
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={pagination.current_page <= 1}
          onClick={() => onPageChange(pagination.current_page - 1)}
          className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        <button
          type="button"
          disabled={pagination.current_page >= pagination.last_page}
          onClick={() => onPageChange(pagination.current_page + 1)}
          className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default function AdminBillingPage() {
  const [tab, setTab] = useState<BillingTab>("subscriptions");
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [transactions, setTransactions] = useState<AdminPaymentTransaction[]>(
    [],
  );

  const [pagination, setPagination] =
    useState<BillingPagination>(emptyPagination);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [provider, setProvider] = useState("");
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingTable, setLoadingTable] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    try {
      setLoadingSummary(true);
      setSummary(await getBillingSummary());
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Unable to load billing summary."),
      );
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadTable = useCallback(async () => {
    try {
      setLoadingTable(true);
      setError("");

      const filters = {
        page,
        per_page: 15,
        status: status || undefined,
        search: search || undefined,
      };

      if (tab === "subscriptions") {
        const data = await getAdminSubscriptions(filters);
        setSubscriptions(data.subscriptions);
        setPagination(data.pagination);
      }

      if (tab === "invoices") {
        const data = await getAdminInvoices(filters);
        setInvoices(data.invoices);
        setPagination(data.pagination);
      }

      if (tab === "transactions") {
        const data = await getAdminTransactions({
          ...filters,
          provider: provider || undefined,
        });

        setTransactions(data.transactions);
        setPagination(data.pagination);
      }
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Unable to load billing records."),
      );
    } finally {
      setLoadingTable(false);
    }
  }, [page, provider, search, status, tab]);

  useEffect(() => {
    const initialSummaryLoad = window.setTimeout(() => {
      void loadSummary();
    }, 0);

    return () => {
      window.clearTimeout(initialSummaryLoad);
    };
  }, [loadSummary]);

  useEffect(() => {
    const initialTableLoad = window.setTimeout(() => {
      void loadTable();
    }, 0);

    return () => {
      window.clearTimeout(initialTableLoad);
    };
  }, [loadTable]);

  function changeTab(nextTab: BillingTab) {
    setTab(nextTab);
    setPage(1);
    setStatus("");
    setProvider("");
    setSearch("");
    setSearchInput("");
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  const cards = summary
    ? [
        {
          label: "Active subscriptions",
          value: summary.subscriptions.active,
          detail: `${summary.subscriptions.total} total subscriptions`,
          icon: UsersRound,
          color: "bg-blue-50 text-blue-700",
        },
        {
          label: "Paid invoices",
          value: summary.invoices.paid,
          detail: `${summary.invoices.open} currently open`,
          icon: FileText,
          color: "bg-violet-50 text-violet-700",
        },
        {
          label: "Outstanding",
          value: money(summary.invoices.outstanding_amount),
          detail: `${summary.invoices.past_due} past due invoices`,
          icon: Clock3,
          color: "bg-amber-50 text-amber-700",
        },
        {
          label: "Successful payments",
          value: money(summary.transactions.successful_amount),
          detail: `${summary.transactions.succeeded} transactions`,
          icon: Banknote,
          color: "bg-emerald-50 text-emerald-700",
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-7 sm:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Revenue management
          </p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
            Billing
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-slate-500">
            Monitor subscriptions, invoices, payment activity and outstanding
            balances.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void loadSummary();
            void loadTable();
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      <section className="mt-6 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="border-b border-[#edf0f5] px-4 py-3">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Billing summary
          </h2>

          <p className="mt-0.5 text-[11px] text-slate-400">
            Subscription, invoice and payment activity across Vizo.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4">
          {loadingSummary
            ? Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[102px] animate-pulse border-r border-[#edf0f5] bg-slate-50/50"
                />
              ))
            : cards.map((card, index) => (
                <div
                  key={card.label}
                  className={`min-w-0 px-5 py-4 ${
                    index > 0
                      ? "border-l border-[#edf0f5]"
                      : ""
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-400">
                    {card.label}
                  </p>

                  <p className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-slate-900">
                    {card.value}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {card.detail}
                  </p>
                </div>
              ))}
        </div>
      </section>

      <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="border-b border-[#edf0f5] px-4">
          <div className="flex gap-2 overflow-x-auto">
            {(
              [
                ["subscriptions", "Subscriptions", CreditCard],
                ["invoices", "Invoices", FileText],
                ["transactions", "Transactions", CheckCircle2],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => changeTab(value)}
                className={`inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-[12px] font-semibold ${
                  tab === value
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b border-[#edf0f5] p-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={submitSearch} className="flex w-full max-w-[620px] gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={`Search ${tab}...`}
                className="h-10 w-full rounded-lg border border-[#dfe3ec] bg-white pl-10 pr-3 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
              />
            </div>

            <button
              type="submit"
              className="h-10 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white hover:bg-indigo-600"
            >
              Search
            </button>
          </form>

          <div className="flex gap-2">
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[12px] font-medium text-slate-700 outline-none focus:border-indigo-300"
            >
              <option value="">All statuses</option>

              {tab === "subscriptions" ? (
                <>
                  <option value="trialing">Trialing</option>
                  <option value="active">Active</option>
                  <option value="past_due">Past due</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="expired">Expired</option>
                </>
              ) : null}

              {tab === "invoices" ? (
                <>
                  <option value="draft">Draft</option>
                  <option value="open">Open</option>
                  <option value="paid">Paid</option>
                  <option value="past_due">Past due</option>
                  <option value="void">Void</option>
                  <option value="uncollectible">Uncollectible</option>
                  <option value="refunded">Refunded</option>
                </>
              ) : null}

              {tab === "transactions" ? (
                <>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="succeeded">Succeeded</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </>
              ) : null}
            </select>

            {tab === "transactions" ? (
              <input
                value={provider}
                onChange={(event) => {
                  setProvider(event.target.value);
                  setPage(1);
                }}
                placeholder="Provider"
                className="h-10 w-36 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[12px] text-slate-700 outline-none focus:border-indigo-300"
              />
            ) : null}
          </div>
        </div>

        {loadingTable ? (
          <div className="grid min-h-[260px] place-items-center">
            <div className="text-center text-slate-500">
              <Loader2 size={23} className="mx-auto animate-spin text-indigo-500" />
              <p className="mt-3 text-[12px]">Loading billing records...</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {tab === "subscriptions" ? (
              <table className="w-full min-w-[900px] text-left text-[12px]">
                <thead className="bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Cycle</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Period ends</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0f5]">
                  {subscriptions.map((item) => (
                    <tr key={item.public_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {item.business.name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {item.business.owner_email ?? "No owner email"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {item.plan.name}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(item.price, item.currency)}
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-600">
                        {item.billing_cycle}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {dateTime(item.current_period_ends_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            {tab === "invoices" ? (
              <table className="w-full min-w-[980px] text-left text-[12px]">
                <thead className="bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Due</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Issued</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0f5]">
                  {invoices.map((item) => (
                    <tr key={item.public_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {item.invoice_number}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {item.plan?.name ?? "No plan"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-800">
                          {item.business.name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {item.business.owner_email}
                        </p>
                      </td>
                      <td className="px-6 py-4 font-bold">
                        {money(item.total, item.currency)}
                      </td>
                      <td className="px-6 py-4 text-emerald-700">
                        {money(item.amount_paid, item.currency)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(item.amount_due, item.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {dateTime(item.issued_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            {tab === "transactions" ? (
              <table className="min-w-[1160px] w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0f5]">
                  {transactions.map((item) => (
                    <tr key={item.public_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {item.reference}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {item.invoice_number ?? "No invoice"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-800">
                          {item.business.name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {item.customer_email ??
                            item.business.owner_email ??
                            "—"}
                        </p>
                      </td>
                      <td className="px-6 py-4 capitalize text-slate-700">
                        {item.provider ?? "—"}
                      </td>
                      <td className="px-6 py-4 capitalize text-slate-700">
                        {item.payment_method?.replaceAll("_", " ") ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {money(item.amount, item.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {dateTime(item.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <AdminManualPaymentReviewButton
                          transaction={item}
                          onReviewed={() => {
                            void loadSummary();
                            void loadTable();
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            {pagination.total === 0 ? (
              <div className="grid min-h-64 place-items-center p-8 text-center">
                <div>
                  <CreditCard className="mx-auto size-9 text-slate-300" />
                  <p className="mt-3 font-black text-slate-800">
                    No billing records found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Try changing your search or status filter.
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        )}

        <Pagination pagination={pagination} onPageChange={setPage} />
      </section>
    </div>
  );
}
