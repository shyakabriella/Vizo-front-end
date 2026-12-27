"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api";

type Business = {
  public_id: string;
  name: string;
  currency: string;
};

type Money = {
  currency: string;
  amount_minor: string;
  status?: string;
};

type Growth = {
  business: Business;
  period: {
    days: number;
    from: string;
    to: string;
    timezone: string;
  };
  visibility: {
    hosted_website: {
      exists: boolean;
      status: string | null;
      launch_enabled: boolean;
    };
    external_website_configured: boolean;
    publication_exists: boolean;
    citations: number;
    ai_queries: number;
    ai_runs: number;
    last_ai_run_at: string | null;
    visibility_cycles: number;
    google_connection_configured: boolean;
    bing_connection_configured: boolean | null;
    traffic_measurement: {
      available: boolean;
      recorded_events: number;
    };
  };
  conversions: {
    bookings: {
      total: number;
      completed: number;
    };
    orders: {
      total: number;
      completed: number;
      completed_order_value: Money[];
    };
    acquisitions: {
      total: number;
      verified: number;
      pending: number;
      channels: {
        channel: string;
        quantity: number;
      }[];
    };
    measurement_note: string;
  };
  financial: {
    customer_payments: {
      currency: string;
      payments: number;
      gross_minor: string;
      refunded_minor: string;
      net_recorded_minor: string;
    }[];
    gross_commissions: Money[];
    verified_settlements: Money[];
    payments_enabled: boolean;
    commissions_enabled: boolean;
    measurement_note: string;
  };
  recommendations: {
    priority: string;
    title: string;
    description: string;
    href: string;
  }[];
  features: Record<string, boolean>;
};

const panel = "rounded-xl border border-slate-200 bg-white p-5";
const control = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm";
const button = "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

function money(value: string, currency: string) {
  const formatter = new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
  });

  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;

  return formatter.format(Number(value) / 10 ** digits);
}

function Metric({
  label,
  value,
  description,
}: {
  label: string;
  value: number | string;
  description: string;
}) {
  return (
    <div className={panel}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function GrowthPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [business, setBusiness] = useState("");
  const [days, setDays] = useState("30");
  const [data, setData] = useState<Growth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const [businessPage, setBusinessPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      setData(null);
      setBusiness("");
      setBusinesses([]);

      try {
        const result = await api.get("/growth-integration/businesses", {
          params: {
            page: businessPage,
            search: query || undefined,
          },
        });

        if (!active) return;

        const response = result.data.data;

        const items: Business[] = response.items;

        setBusinesses(items);
        setLastPage(response.last_page);

        if (items.length > 0) {
          setBusiness(items[0].public_id);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => { active = false; };
  }, [businessPage, query]);

  useEffect(() => {
    if (!business) return;

    let active = true;

    async function load() {
      setData(null);
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/businesses/${encodeURIComponent(business)}/growth-integration`,
          { params: { days: Number(days) } },
        );

        if (active) setData(response.data.data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => { active = false; };
  }, [business, days, refresh]);

  const visible = data?.business.public_id === business ? data : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 text-slate-800">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">
          Business growth
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Understand your visibility, customers and measured business performance.
        </p>
      </header>

      <section className={panel}>
        <form className="mb-4 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setBusinessPage(1);
            setQuery(search.trim());
          }}>
          <input className={control}
            placeholder="Search your businesses"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <button className={button} disabled={loading}>
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <select className={control + " min-w-56"}
            aria-label="Business"
            value={business}
            disabled={loading || businesses.length === 0}
            onChange={(event) => {
              setData(null);
              setBusiness(event.target.value);
            }}>
            <option value="">Select business</option>

            {businesses.map((item) => (
              <option key={item.public_id} value={item.public_id}>
                {item.name}
              </option>
            ))}
          </select>

          <select className={control}
            aria-label="Reporting period"
            value={days}
            onChange={(event) => {
              setData(null);
              setDays(event.target.value);
            }}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 365 days</option>
          </select>

          <button className={button}
            disabled={loading || !business}
            onClick={() => setRefresh((current) => current + 1)}>
            Refresh report
          </button>
        </div>

        {lastPage > 1 && (
          <div className="mt-3 flex items-center gap-3">
            <button className={control}
              disabled={loading || businessPage <= 1}
              onClick={() => setBusinessPage((current) => current - 1)}>
              Previous
            </button>

            <span className="text-xs">
              Businesses page {businessPage} of {lastPage}
            </span>

            <button className={control}
              disabled={loading || businessPage >= lastPage}
              onClick={() => setBusinessPage((current) => current + 1)}>
              Next
            </button>
          </div>
        )}
      </section>

      {error && (
        <p role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && <p className="text-sm">Loading growth report...</p>}

      {!loading && !error && businesses.length === 0 && (
        <div className={panel}>
          <p>No eligible businesses found.</p>
          <p className="mt-2 text-sm text-slate-500">
            Growth reports are currently available to business owners.
          </p>
        </div>
      )}

      {visible && !loading && (
        <>
          <section>
            <h2 className="font-semibold text-slate-900">
              {visible.business.name}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {visible.period.from} — {visible.period.to}
              {" · "}{visible.period.timezone}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">Visibility overview</h2>

            <p className="text-xs text-slate-500">
              Lifetime activity and current configuration.
            </p>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric label="AI monitoring runs"
                value={visible.visibility.ai_runs}
                description="Recorded monitoring attempts" />

              <Metric label="AI queries"
                value={visible.visibility.ai_queries}
                description="Configured query records" />

              <Metric label="Business citations"
                value={visible.visibility.citations}
                description="Recorded citations, not necessarily verified" />

              <Metric label="Website events"
                value={visible.visibility.traffic_measurement.recorded_events}
                description="Events, not unique visitors" />
            </div>
          </section>

          <section className={panel}>
            <h2 className="mb-4 font-semibold">Connected visibility tools</h2>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                [
                  "Hosted website",
                  visible.visibility.hosted_website.status ?? "Not created",
                  "/dashboard/website",
                ],
                [
                  "Google Search Console",
                  visible.visibility.google_connection_configured
                    ? "Connection recorded" : "Not connected",
                  "/dashboard/website-connect",
                ],
                [
                  "Bing Webmaster",
                  visible.visibility.bing_connection_configured === null
                    ? "Status unavailable"
                    : visible.visibility.bing_connection_configured
                      ? "Connection recorded" : "Not connected",
                  "/dashboard/website",
                ],
                [
                  "AI visibility",
                  `${visible.visibility.ai_runs} recorded runs`,
                  "/dashboard/visibility-audit",
                ],
                [
                  "Business authority",
                  `${visible.visibility.citations} citation records`,
                  "/dashboard/visibility-audit",
                ],
                [
                  "Traffic analytics",
                  visible.visibility.traffic_measurement.available
                    ? "Measurement records available" : "Not configured",
                  "/dashboard/analytics",
                ],
              ].map(([title, status, href]) => (
                <Link key={title} href={href}
                  className="rounded-lg border p-4 hover:border-indigo-400">
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-2 text-xs text-slate-500">{status}</p>
                  <p className="mt-3 text-xs font-medium text-indigo-600">
                    Open workspace
                  </p>
                </Link>
              ))}
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Recorded connections do not guarantee current provider access,
              indexing or search ranking.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">Customer conversion</h2>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric label="Bookings"
                value={visible.conversions.bookings.total}
                description={`${visible.conversions.bookings.completed} completed`} />

              <Metric label="Orders"
                value={visible.conversions.orders.total}
                description={`${visible.conversions.orders.completed} completed`} />

              <Metric label="Verified acquisitions"
                value={visible.conversions.acquisitions.verified}
                description="Independently reviewed records" />

              <Metric label="Pending acquisitions"
                value={visible.conversions.acquisitions.pending}
                description="Awaiting evidence review" />
            </div>

            <p className="text-xs text-slate-500">
              {visible.conversions.measurement_note}
            </p>
          </section>

          <section className={panel}>
            <h2 className="mb-4 font-semibold">
              Verified acquisition channels
            </h2>

            {visible.conversions.acquisitions.channels.length === 0 ? (
              <p className="text-sm text-slate-500">
                No verified acquisition records for this period.
              </p>
            ) : (
              <div className="space-y-4">
                {visible.conversions.acquisitions.channels.map((row) => (
                  <div key={row.channel}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="capitalize">
                        {row.channel.replaceAll("_", " ")}
                      </span>
                      <span>{row.quantity}</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-indigo-500"
                        style={{
                          width: `${100 * row.quantity / Math.max(
                            1, visible.conversions.acquisitions.verified
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className={panel}>
            <h2 className="mb-4 font-semibold">Financial performance</h2>

            {!visible.financial.payments_enabled && (
              <p className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                Customer payment recording is currently disabled.
                Existing verified records, if available, are shown below.
              </p>
            )}

            {visible.financial.customer_payments.length === 0 && (
              <p className="text-sm text-slate-500">
                No verified customer payments for the selected period.
              </p>
            )}

            {visible.financial.customer_payments.map((row) => (
              <div className="mb-4 grid gap-3 sm:grid-cols-3"
                key={row.currency}>
                <Metric label="Verified gross payments"
                  value={money(row.gross_minor, row.currency)}
                  description={`${row.payments} verified payments`} />

                <Metric label="Verified refunds"
                  value={money(row.refunded_minor, row.currency)}
                  description="Associated with these payments" />

                <Metric label="Net recorded payments"
                  value={money(row.net_recorded_minor, row.currency)}
                  description="Gross less verified refunds" />
              </div>
            ))}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <h3 className="mb-3 text-sm font-semibold">
                  Gross commission records
                </h3>

                {visible.financial.gross_commissions.length === 0 && (
                  <p className="text-sm text-slate-500">No records.</p>
                )}

                {visible.financial.gross_commissions.map((row) => (
                  <p className="text-sm"
                    key={`${row.currency}-${row.status}`}>
                    {row.status}: {money(row.amount_minor, row.currency)}
                  </p>
                ))}
              </div>

              <div className="rounded-lg border p-4">
                <h3 className="mb-3 text-sm font-semibold">
                  Verified commission settlements
                </h3>

                {visible.financial.verified_settlements.length === 0 && (
                  <p className="text-sm text-slate-500">No records.</p>
                )}

                {visible.financial.verified_settlements.map((row) => (
                  <p className="text-sm" key={row.currency}>
                    {money(row.amount_minor, row.currency)}
                  </p>
                ))}
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              {visible.financial.measurement_note}
            </p>
          </section>

          <section className={panel}>
            <h2 className="mb-4 font-semibold">
              Recommended growth actions
            </h2>

            <div className="space-y-3">
              {visible.recommendations.map((item) => (
                <div key={item.title}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">

                  <div className="min-w-0 flex-1">
                    <p className="text-xs capitalize text-slate-500">
                      {item.priority} priority
                    </p>

                    <h3 className="mt-1 text-sm font-semibold">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {item.description}
                    </p>
                  </div>

                  <Link href={item.href}
                    className="rounded-lg border px-4 py-2 text-sm font-medium text-indigo-600">
                    Open
                  </Link>
                </div>
              ))}
            </div>
          </section>

          <section className={panel}>
            <h2 className="mb-3 font-semibold">Feature availability</h2>

            <div className="flex flex-wrap gap-3">
              {Object.entries(visible.features).map(([name, enabled]) => (
                <div key={name} className="rounded-lg border px-3 py-2 text-xs">
                  <span className="capitalize">{name}: </span>
                  <span className={enabled ? "text-green-700" : "text-slate-500"}>
                    {enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
