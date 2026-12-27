"use client";

import { useState, type FormEvent } from "react";
import { api, getApiErrorMessage } from "@/lib/api";

type Customer = {
  public_id: string;
  name: string;
  phone: string;
  email: string | null;
  source: string;
  classification: string;
};

type Summary = {
  customers: number;
  payments: Array<{
    currency: string;
    status: string;
    amount_minor: string;
    quantity: number;
  }>;
  commissions: Array<{
    currency: string;
    status: string;
    amount_minor: string;
    quantity: number;
  }>;
  agreements: Array<{
    public_id: string;
    rate_basis_points: number;
    currency: string;
    terms: string;
    status: string;
  }>;
};

const channels = [
  "vizo", "website", "google", "facebook",
  "instagram", "tiktok", "referral",
  "walk_in", "unknown",
];

const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm";
const button = "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

function money(value: string, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency", currency,
  }).format(Number(value) / (currency === "RWF" ? 1 : 100));
}

export function CustomerDashboard() {
  const [business, setBusiness] = useState("");
  const [loadedBusiness, setLoadedBusiness] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("unknown");
  const [classification, setClassification] = useState("unknown");

  function endpoint(reference: string, path: string) {
    return `/businesses/${encodeURIComponent(reference)}/customer-finance/${path}`;
  }

  async function load(reference: string) {
    setBusy(true);
    setError("");
    setSummary(null);
    setCustomers([]);
    setLoadedBusiness("");

    try {
      const response = await api.get(endpoint(reference, "overview"));
      setSummary(response.data.data);
      setLoadedBusiness(reference);

      try {
        const directory = await api.get(endpoint(reference, "customers"));
        setCustomers(directory.data.data.data);
      } catch {
        setCustomers([]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await api.post(endpoint(loadedBusiness, "customers"), {
        name, phone, email: email || null,
        source, classification,
      });

      setName("");
      setPhone("");
      setEmail("");
      setNotice("Customer saved successfully.");
      await load(loadedBusiness);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function acceptAgreement(reference: string) {
    setBusy(true);
    setError("");

    try {
      await api.post(
        endpoint(loadedBusiness, `agreements/${reference}/accept`),
        { accept: true },
      );
      await load(loadedBusiness);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Customers & commissions
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage customer relationships and verified business revenue.
        </p>
      </div>

      <form
        className="flex flex-wrap gap-3 rounded-xl border bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void load(business.trim());
        }}
      >
        <input
          className={field + " max-w-sm"}
          placeholder="Business public ID"
          value={business}
          onChange={(event) => setBusiness(event.target.value)}
          required
        />
        <button className={button} disabled={busy}>
          Load business
        </button>
      </form>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      {busy && <p className="text-sm text-slate-500">Processing...</p>}

      {summary && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border bg-white p-5">
              <p className="text-xs text-slate-500">Customers</p>
              <p className="mt-2 text-2xl font-bold">{summary.customers}</p>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="mb-2 text-xs text-slate-500">Customer payments</p>
              {summary.payments.length === 0 && <p>No payment records.</p>}
              {summary.payments.map((row) => (
                <p key={`${row.currency}-${row.status}`} className="text-sm">
                  {row.status}: {money(row.amount_minor, row.currency)}
                </p>
              ))}
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="mb-2 text-xs text-slate-500">Vizo commissions</p>
              {summary.commissions.length === 0 && <p>No commissions.</p>}
              {summary.commissions.map((row) => (
                <p key={`${row.currency}-${row.status}`} className="text-sm">
                  {row.status}: {money(row.amount_minor, row.currency)}
                </p>
              ))}
            </div>
          </div>

          <section className="rounded-xl border bg-white p-5">
            <h2 className="mb-4 font-semibold">Register customer</h2>

            <form className="grid gap-3 sm:grid-cols-2" onSubmit={addCustomer}>
              <input className={field} placeholder="Full name"
                value={name} onChange={(e) => setName(e.target.value)} required />
              <input className={field} placeholder="+250..."
                value={phone} onChange={(e) => setPhone(e.target.value)} required />
              <input className={field} type="email" placeholder="Email (optional)"
                value={email} onChange={(e) => setEmail(e.target.value)} />

              <select className={field} value={source}
                onChange={(e) => setSource(e.target.value)}>
                {channels.map((channel) => (
                  <option key={channel} value={channel}>{channel}</option>
                ))}
              </select>

              <select className={field} value={classification}
                onChange={(e) => setClassification(e.target.value)}>
                <option value="unknown">Unknown customer history</option>
                <option value="new">New customer</option>
                <option value="existing">Existing customer</option>
              </select>

              <button className={button} disabled={busy}>Save customer</button>
            </form>
          </section>

          <section className="overflow-x-auto rounded-xl border bg-white p-5">
            <h2 className="mb-4 font-semibold">Customer directory</h2>

            {customers.length === 0 ? (
              <p className="text-sm text-slate-500">No accessible customer records.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b text-slate-500">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr className="border-b" key={customer.public_id}>
                      <td className="p-3 font-medium">{customer.name}</td>
                      <td className="p-3">{customer.phone}</td>
                      <td className="p-3">{customer.source}</td>
                      <td className="p-3">{customer.classification}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="rounded-xl border bg-white p-5">
            <h2 className="mb-4 font-semibold">Commission agreements</h2>

            {summary.agreements.length === 0 && (
              <p className="text-sm text-slate-500">No commission agreements yet.</p>
            )}

            {summary.agreements.map((agreement) => (
              <div key={agreement.public_id} className="mb-3 rounded-lg border p-4">
                <p className="font-semibold">
                  {agreement.rate_basis_points / 100}% commission
                </p>
                <p className="mt-1 text-sm text-slate-500">{agreement.status}</p>
                <p className="my-3 whitespace-pre-wrap text-sm">{agreement.terms}</p>

                {agreement.status === "proposed" && (
                  <button className={button} disabled={busy}
                    onClick={() => {
                      if (window.confirm("Accept these commission agreement terms?")) {
                        void acceptAgreement(agreement.public_id);
                      }
                    }}>
                    Accept agreement
                  </button>
                )}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
