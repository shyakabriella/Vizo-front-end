"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

type Overview = {
  counts: Record<string, number>;
  reviews: Record<string, number>;
  features: Record<string, boolean>;
};

type Business = {
  public_id: string;
  name: string;
  status: string;
  currency: string;
};

type QueueType =
  | "acquisitions"
  | "payments"
  | "refunds"
  | "settlements"
  | "disputes"
  | "agreements";

type Review = {
  public_id: string;
  business_reference: string;
  business_name: string;
  status: string;
  amount_minor?: string;
  currency?: string;
  channel?: string;
  terms?: string;
  rate_basis_points?: number;
  created_at: string;
};

type AuditRow = {
  business_name: string;
  actor_name: string;
  entity_type: string;
  entity_reference: string;
  event: string;
  created_at: string;
};

type Revenue = {
  gross_commissions: {
    currency: string;
    status: string;
    quantity: number;
    gross_commission_minor: string;
  }[];
  verified_settlements: {
    currency: string;
    received_minor: string;
  }[];
  refund_reversals: {
    currency: string;
    reversed_minor: string;
  }[];
};

const base = "/admin/platform-operations";

const panel = "rounded-xl border border-slate-200 bg-white p-5";
const button = "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const secondary = "rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium disabled:opacity-40";
const input = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";

const shortcuts = [
  ["Businesses", "/admin/businesses"],
  ["Users", "/admin/users"],
  ["Hosted websites", "/admin/websites"],
  ["Billing", "/admin/billing"],
  ["Advertising", "/admin/advertising"],
  ["Analytics", "/admin/analytics"],
  ["Plans", "/admin/plans"],
  ["Support", "/admin/support"],
  ["System settings", "/admin/settings"],
];

function label(value: string) {
  return value.replaceAll("_", " ");
}

function money(value: string, currency: string) {
  const formatter = new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
  });

  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;

  return formatter.format(Number(value) / 10 ** digits);
}

export default function PlatformOperationsPage() {
  const auth = useAuth();

  const [overview, setOverview] = useState<Overview | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [revenue, setRevenue] = useState<Revenue | null>(null);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [queue, setQueue] = useState<Review[]>([]);
  const [type, setType] = useState<QueueType>("acquisitions");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [auditLastPage, setAuditLastPage] = useState(1);
  const [businessPage, setBusinessPage] = useState(1);
  const [businessLastPage, setBusinessLastPage] = useState(1);
  const [search, setSearch] = useState("");
  const [business, setBusiness] = useState("");
  const [rate, setRate] = useState("");
  const [terms, setTerms] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const [selected, setSelected] = useState<Review | null>(null);
  const [evidence, setEvidence] = useState<{
    evidence?: string;
    reference?: string;
    reason?: string;
  } | null>(null);


  async function loadQueue(nextType: QueueType, nextPage = 1) {
    setBusy(true);
    setError("");
    setSelected(null);
    setEvidence(null);
    setQueue([]);

    try {
      const response = await api.get(`${base}/queue`, {
        params: { type: nextType, page: nextPage },
      });

      const data = response.data.data;

      setType(nextType);
      setQueue(data.data);
      setPage(data.current_page);
      setLastPage(data.last_page);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function loadBusinesses(nextPage = 1) {
    try {
      const response = await api.get(`${base}/businesses`, {
        params: { search, page: nextPage },
      });

      setBusinesses(response.data.data.data);
      setBusinessPage(response.data.data.current_page);
      setBusinessLastPage(response.data.data.last_page);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  async function loadAudit(nextPage = 1) {
    try {
      const response = await api.get(`${base}/audit`, {
        params: { page: nextPage },
      });

      setAudit(response.data.data.data);
      setAuditPage(response.data.data.current_page);
      setAuditLastPage(response.data.data.last_page);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  async function refresh() {
    setError("");

    try {
      const [summary, financial] = await Promise.all([
        api.get(`${base}/overview`),
        api.get(`${base}/revenue`),
      ]);

      setOverview(summary.data.data);
      setRevenue(financial.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  useEffect(() => {
    if (!auth.isAuthenticated || !auth.isAdmin) {
      setOverview(null);
      setQueue([]);
      setRevenue(null);
      setAudit([]);
      setBusinesses([]);
      setSelected(null);
      setEvidence(null);
      return;
    }

    let active = true;

    async function initialize() {
      try {
        const [summary, financial, records, companies, history] =
          await Promise.all([
            api.get(`${base}/overview`),
            api.get(`${base}/revenue`),
            api.get(`${base}/queue`, {
              params: { type: "acquisitions", page: 1 },
            }),
            api.get(`${base}/businesses`),
            api.get(`${base}/audit`),
          ]);

        if (!active) return;

        setOverview(summary.data.data);
        setRevenue(financial.data.data);
        setQueue(records.data.data.data);
        setLastPage(records.data.data.last_page);
        setBusinesses(companies.data.data.data);
        setBusinessLastPage(companies.data.data.last_page);
        setAudit(history.data.data.data);
        setAuditLastPage(history.data.data.last_page);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      }
    }

    void initialize();

    return () => { active = false; };
  }, [auth.isAuthenticated, auth.isAdmin]);

  function financePath(row: Review, path: string) {
    return `/businesses/${encodeURIComponent(row.business_reference)}/customer-finance/${path}`;
  }

  async function inspect(row: Review) {
    setBusy(true);
    setError("");
    setSelected(null);
    setEvidence(null);

    try {
      let path: string;

      if (type === "acquisitions") {
        path = `evidence/acquisition/${row.public_id}`;
      } else if (type === "payments") {
        path = `evidence/payment/${row.public_id}`;
      } else if (type === "refunds") {
        path = `financial-evidence/refund/${row.public_id}`;
      } else if (type === "settlements") {
        path = `financial-evidence/settlement/${row.public_id}`;
      } else {
        return;
      }

      const response = await api.get(financePath(row, path));

      setSelected(row);
      setEvidence(response.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function review(decision: "verified" | "rejected") {
    if (!selected || !evidence) return;

    if (!window.confirm(`Confirm ${decision} for this record?`)) return;

    setBusy(true);
    setError("");

    try {
      await api.post(
        financePath(selected, `${type}/${selected.public_id}/review`),
        { decision },
      );

      setSelected(null);
      setEvidence(null);
      setNotice("Review recorded successfully.");

      await refresh();
      await loadQueue(type, page);
      await loadAudit();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function proposeAgreement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!business || !terms.trim()) return;

    const points = Math.round(Number(rate) * 100);

    if (!Number.isFinite(points) || points < 1 || points > 10000) {
      setError("Enter a commission rate between 0.01% and 100%.");
      return;
    }

    if (!window.confirm("Submit these terms for business-owner acceptance?")) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api.post(
        `/businesses/${encodeURIComponent(business)}/customer-finance/agreements`,
        { rate_basis_points: points, terms },
      );

      setRate("");
      setTerms("");
      setNotice("Agreement submitted for business-owner acceptance.");

      await refresh();
      await loadQueue("agreements");
      await loadAudit();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (auth.isLoading) {
    return <p className="p-6">Loading administration...</p>;
  }

  if (!auth.isAuthenticated || !auth.isAdmin) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">Access denied</h1>
        <Link href="/login" className="text-indigo-600">Sign in</Link>
      </div>
    );
  }

  const reviewEnabled =
    overview?.features.customers === true &&
    (
      type === "acquisitions" ||
      (["payments", "refunds"].includes(type) &&
        overview.features.customer_payments) ||
      (type === "settlements" && overview.features.commissions)
    );

  return (
    <main className="min-h-screen bg-[#f7f8fc] p-4 text-slate-800 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/admin" className="text-sm font-medium text-indigo-600">
              Administration
            </Link>

            <h1 className="mt-2 text-2xl font-bold">
              Platform operations
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage Vizo businesses, reviews and financial operations.
            </p>
          </div>

          <button className={secondary} disabled={busy}
            onClick={() => void refresh()}>
            Refresh
          </button>
        </header>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {notice && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {notice}
          </p>
        )}

        {!overview && !error && <p>Loading platform statistics...</p>}

        {overview && (
          <>
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Object.entries(overview.counts).map(([key, count]) => (
                <div key={key} className={panel}>
                  <p className="text-xs capitalize text-slate-500">
                    {label(key)}
                  </p>
                  <p className="mt-2 text-2xl font-bold">{count}</p>
                </div>
              ))}
            </section>

            <section className={panel}>
              <h2 className="mb-4 font-semibold">Administration tools</h2>

              <div className="grid gap-3 sm:grid-cols-3">
                {shortcuts.map(([name, href]) => (
                  <Link key={href} href={href}
                    className="rounded-lg border px-4 py-3 text-sm hover:border-indigo-400">
                    {name}
                  </Link>
                ))}
              </div>
            </section>

            <section className={panel}>
              <h2 className="mb-3 font-semibold">Feature readiness</h2>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(overview.features).map(([key, enabled]) => (
                  <div key={key}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <span className="text-sm capitalize">{label(key)}</span>

                    <span className={enabled
                      ? "text-xs font-medium text-green-700"
                      : "text-xs font-medium text-slate-500"}>
                      {enabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Feature status is read-only. Activation requires an approved release.
              </p>
            </section>

            <section className={panel}>
              <h2 className="mb-4 font-semibold">Financial review queue</h2>

              <div className="mb-4 flex flex-wrap gap-2">
                {Object.entries(overview.reviews).map(([key, count]) => (
                  <button key={key}
                    disabled={busy}
                    className={type === key ? button : secondary}
                    onClick={() => void loadQueue(key as QueueType)}>
                    <span className="capitalize">{key}</span> ({count})
                  </button>
                ))}
              </div>

              {busy && <p className="mb-3 text-sm">Processing...</p>}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-slate-500">
                    <tr>
                      <th className="p-3">Business</th>
                      <th className="p-3">Reference</th>
                      <th className="p-3">Details</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {queue.map((row) => (
                      <tr key={row.public_id} className="border-b">
                        <td className="p-3 font-medium">{row.business_name}</td>

                        <td className="p-3 text-xs">{row.public_id}</td>

                        <td className="p-3">
                          {row.amount_minor != null && row.currency
                            ? money(row.amount_minor, row.currency)
                            : row.rate_basis_points != null
                              ? `${row.rate_basis_points / 100}%`
                              : row.channel ?? "—"}
                        </td>

                        <td className="p-3">{row.status}</td>

                        <td className="p-3">
                          {type === "agreements" ? (
                            <span className="text-xs text-slate-500">
                              Awaiting owner
                            </span>
                          ) : type === "disputes" ? (
                            <span className="text-xs text-slate-500">
                              Manual dispute review required
                            </span>
                          ) : (
                            <button className={secondary}
                              disabled={busy || !reviewEnabled}
                              onClick={() => void inspect(row)}>
                              Review evidence
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!busy && queue.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-500">
                  No pending records.
                </p>
              )}

              <div className="mt-4 flex items-center gap-3">
                <button className={secondary}
                  disabled={busy || page <= 1}
                  onClick={() => void loadQueue(type, page - 1)}>
                  Previous
                </button>
                <span className="text-xs">Page {page} of {lastPage}</span>
                <button className={secondary}
                  disabled={busy || page >= lastPage}
                  onClick={() => void loadQueue(type, page + 1)}>
                  Next
                </button>
              </div>

              {selected && evidence && (
                <div className="mt-5 space-y-4 rounded-xl border p-4">
                  <h3 className="font-semibold">
                    Evidence — {selected.business_name}
                  </h3>

                  <p className="text-xs">{selected.public_id}</p>

                  <p className="break-all text-sm">
                    Reference: {evidence.reference ?? "Not supplied"}
                  </p>

                  {evidence.reason && (
                    <p className="whitespace-pre-wrap text-sm">
                      Reason: {evidence.reason}
                    </p>
                  )}

                  <div className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-sm">
                    {evidence.evidence ?? "No evidence supplied."}
                  </div>

                  <p className="text-xs text-slate-500">
                    Verify the original external evidence before approving.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <button className={button}
                      disabled={busy || !reviewEnabled}
                      onClick={() => void review("verified")}>
                      Verify
                    </button>

                    <button className={secondary}
                      disabled={busy || !reviewEnabled}
                      onClick={() => void review("rejected")}>
                      Reject
                    </button>

                    <button className={secondary} disabled={busy}
                      onClick={() => {
                        setSelected(null);
                        setEvidence(null);
                      }}>
                      Close
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className={panel}>
              <h2 className="mb-4 font-semibold">Commission agreements</h2>

              <form className="mb-4 flex gap-2" onSubmit={(event) => {
                event.preventDefault();
                void loadBusinesses();
              }}>
                <input className={input}
                  placeholder="Search businesses"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)} />
                <button className={secondary}>Search</button>
              </form>

              <div className="mb-4 flex items-center gap-2">
                <button className={secondary} disabled={businessPage <= 1}
                  onClick={() => void loadBusinesses(businessPage - 1)}>
                  Previous
                </button>

                <span className="text-xs">
                  Page {businessPage} of {businessLastPage}
                </span>

                <button className={secondary}
                  disabled={businessPage >= businessLastPage}
                  onClick={() => void loadBusinesses(businessPage + 1)}>
                  Next
                </button>
              </div>

              <form className="grid gap-3"
                onSubmit={proposeAgreement}>

                <select className={input} value={business}
                  onChange={(event) => setBusiness(event.target.value)}
                  required>
                  <option value="">Select business</option>
                  {businesses.map((company) => (
                    <option key={company.public_id} value={company.public_id}>
                      {company.name} — {company.currency}
                    </option>
                  ))}
                </select>

                <input className={input}
                  type="number" min="0.01" max="100" step="0.01"
                  placeholder="Commission percentage"
                  required value={rate}
                  onChange={(event) => setRate(event.target.value)} />

                <textarea className={input}
                  rows={5}
                  maxLength={10000}
                  placeholder="Agreement terms and commission eligibility"
                  required value={terms}
                  onChange={(event) => setTerms(event.target.value)} />

                <button className={button}
                  disabled={busy || !overview.features.customers ||
                    !overview.features.commissions}>
                  Propose commission agreement
                </button>
              </form>
            </section>

            {revenue && (
              <section className={panel}>
                <h2 className="mb-4 font-semibold">Commission ledger</h2>

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <h3 className="mb-2 text-sm font-semibold">
                      Gross commission records
                    </h3>

                    {revenue.gross_commissions.map((row) => (
                      <p className="text-sm"
                        key={`${row.currency}-${row.status}`}>
                        {label(row.status)}: {
                          money(row.gross_commission_minor, row.currency)
                        }
                      </p>
                    ))}

                    {!revenue.gross_commissions.length && <p>—</p>}
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-semibold">
                      Verified settlements
                    </h3>

                    {revenue.verified_settlements.map((row) => (
                      <p key={row.currency} className="text-sm">
                        {money(row.received_minor, row.currency)}
                      </p>
                    ))}

                    {!revenue.verified_settlements.length && <p>—</p>}
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-semibold">
                      Refund reversals
                    </h3>

                    {revenue.refund_reversals.map((row) => (
                      <p key={row.currency} className="text-sm">
                        {money(row.reversed_minor, row.currency)}
                      </p>
                    ))}

                    {!revenue.refund_reversals.length && <p>—</p>}
                  </div>
                </div>

                <p className="mt-4 text-xs text-slate-500">
                  Gross commissions are not confirmed net revenue.
                  Settlement credits, disputes and waivers require reconciliation.
                </p>
              </section>
            )}

            <section className={panel}>
              <h2 className="mb-4 font-semibold">Financial audit history</h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-slate-500">
                    <tr>
                      <th className="p-3">Business</th>
                      <th className="p-3">Actor</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {audit.map((row, index) => (
                      <tr key={`${row.entity_reference}-${index}`}
                        className="border-b">
                        <td className="p-3">{row.business_name}</td>
                        <td className="p-3">{row.actor_name}</td>
                        <td className="p-3">
                          {label(row.entity_type)} — {label(row.event)}
                        </td>
                        <td className="p-3">{row.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!audit.length && (
                <p className="py-4 text-sm text-slate-500">
                  No financial activity recorded.
                </p>
              )}

              <div className="mt-4 flex items-center gap-3">
                <button className={secondary} disabled={auditPage <= 1}
                  onClick={() => void loadAudit(auditPage - 1)}>
                  Previous
                </button>

                <span className="text-xs">
                  Page {auditPage} of {auditLastPage}
                </span>

                <button className={secondary}
                  disabled={auditPage >= auditLastPage}
                  onClick={() => void loadAudit(auditPage + 1)}>
                  Next
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
