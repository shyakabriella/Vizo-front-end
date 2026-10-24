"use client";

import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock3,
  Copy,
  LoaderCircle,
  ReceiptText,
  Smartphone,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  type FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";

import { getApiErrorMessage } from "@/lib/api";
import {
  getManualPayment,
  submitManualPayment,
} from "@/services/billing.service";
import type {
  ManualPaymentDetails,
  ManualPaymentInstructions,
} from "@/types/billing";

function money(value: string | number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function CopyButton({ value }: { value?: string | null }) {
  const [copied, setCopied] = useState(false);

  if (!value) {
    return null;
  }

  async function copy() {
    await navigator.clipboard.writeText(value ?? "");
    setCopied(true);

    window.setTimeout(() => {
      setCopied(false);
    }, 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
    >
      {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function StatusNotice({ payment }: { payment: ManualPaymentDetails }) {
  if (payment.status === "succeeded") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 shrink-0" />
          <div>
            <p className="font-black">Payment approved</p>
            <p className="mt-1 text-sm">
              Your invoice is paid and your subscription is active.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (payment.status === "processing") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-800">
        <div className="flex items-start gap-3">
          <Clock3 className="mt-0.5 shrink-0" />
          <div>
            <p className="font-black">Waiting for administrator review</p>
            <p className="mt-1 text-sm">
              Your payment information was submitted successfully.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (payment.status === "failed") {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0" />
          <div>
            <p className="font-black">Payment rejected</p>
            <p className="mt-1 text-sm">
              {payment.failure_message ??
                "Contact support for more information."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

function ManualPaymentContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference")?.trim() ?? "";

  const [payment, setPayment] = useState<ManualPaymentDetails | null>(null);
  const [instructions, setInstructions] =
    useState<ManualPaymentInstructions | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [payerName, setPayerName] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentPhone, setPaymentPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<File | null>(null);

  const loadPayment = useCallback(async () => {
    if (!reference) {
      setError("The payment reference is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await getManualPayment(reference);

      setPayment(result.payment);
      setInstructions(result.instructions);
      setPayerName(result.payment.manual_payment.payer_name ?? "");
      setPaymentReference(
        result.payment.manual_payment.payment_reference ?? "",
      );
      setPaymentPhone(
        result.payment.manual_payment.payment_phone ??
          result.payment.customer_phone ??
          "",
      );
      setNotes(result.payment.manual_payment.notes ?? "");
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Unable to load this payment."),
      );
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    void loadPayment();
  }, [loadPayment]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!reference) {
      return;
    }

    if (!paymentReference.trim() && !proof) {
      setError("Enter the payment reference or upload payment proof.");
      return;
    }

    const formData = new FormData();

    formData.append("payer_name", payerName.trim());
    formData.append("payment_reference", paymentReference.trim());
    formData.append("payment_phone", paymentPhone.trim());
    formData.append("notes", notes.trim());

    if (proof) {
      formData.append("proof", proof);
    }

    try {
      setSubmitting(true);
      setError("");
      setMessage("");

      const result = await submitManualPayment(reference, formData);

      setPayment(result.payment);
      setMessage(
        result.message ?? "Payment submitted successfully for review.",
      );
    } catch (requestError) {
      console.error("Manual payment submission failed:", requestError);

      setError(
        getApiErrorMessage(
          requestError,
          requestError instanceof Error
            ? requestError.message
            : "Unable to submit the payment.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="text-center text-slate-500">
          <LoaderCircle className="mx-auto size-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm">Loading payment...</p>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div className="w-full max-w-lg rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto size-10 text-red-500" />
          <h1 className="mt-4 text-2xl font-black text-slate-950">
            Payment unavailable
          </h1>
          <p className="mt-3 text-sm text-red-700">
            {error || "The payment could not be found."}
          </p>
          <Link
            href="/dashboard/billing"
            className="mt-6 inline-flex items-center gap-2 font-bold text-blue-600"
          >
            <ArrowLeft size={17} />
            Return to billing
          </Link>
        </div>
      </main>
    );
  }

  const canSubmit =
    payment.status === "pending" || payment.status === "processing";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard/billing"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Return to billing
        </Link>

        <div className="mt-6">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-600">
            Manual payment
          </p>
          <h1 className="mt-2 text-3xl font-black text-slate-950 sm:text-4xl">
            Complete your Vizo payment
          </h1>
          <p className="mt-3 text-slate-600">
            Pay using the details below, then submit your payment information
            for verification.
          </p>
        </div>

        <div className="mt-8">
          <StatusNotice payment={payment} />
        </div>

        {message ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {message}
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        ) : null}

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <ReceiptText className="text-blue-600" />
                <h2 className="text-xl font-black text-slate-950">
                  Payment summary
                </h2>
              </div>

              <dl className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Business</dt>
                  <dd className="text-right font-bold text-slate-900">
                    {payment.business.name}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Plan</dt>
                  <dd className="text-right font-bold text-slate-900">
                    {payment.invoice?.plan_name ?? "Vizo subscription"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Invoice</dt>
                  <dd className="text-right font-bold text-slate-900">
                    {payment.invoice?.invoice_number ?? "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Reference</dt>
                  <dd className="text-right">
                    <p className="font-bold text-slate-900">
                      {payment.reference}
                    </p>
                    <CopyButton value={payment.reference} />
                  </dd>
                </div>
                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-end justify-between gap-4">
                    <dt className="font-bold text-slate-600">Amount to pay</dt>
                    <dd className="text-2xl font-black text-slate-950">
                      {money(payment.amount, payment.currency)}
                    </dd>
                  </div>
                </div>
              </dl>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Smartphone className="text-emerald-600" />
                <h2 className="text-xl font-black text-slate-950">
                  Mobile Money
                </h2>
              </div>

              <div className="mt-5 rounded-2xl bg-emerald-50 p-5">
                <p className="text-sm text-emerald-700">
                  Send the exact payment amount to:
                </p>
                <p className="mt-2 text-2xl font-black text-emerald-950">
                  {instructions?.mobile_money_number ?? "Contact Vizo support"}
                </p>
                <p className="mt-1 font-bold text-emerald-800">
                  {instructions?.mobile_money_name}
                </p>
                <div className="mt-3">
                  <CopyButton value={instructions?.mobile_money_number} />
                </div>
              </div>

              {instructions?.bank_account_number ? (
                <>
                  <div className="mt-7 flex items-center gap-3">
                    <Building2 className="text-indigo-600" />
                    <h2 className="text-xl font-black text-slate-950">
                      Bank transfer
                    </h2>
                  </div>

                  <div className="mt-5 rounded-2xl bg-indigo-50 p-5 text-sm">
                    <p className="font-black text-indigo-950">
                      {instructions.bank_name}
                    </p>
                    <p className="mt-2 text-indigo-800">
                      {instructions.bank_account_name}
                    </p>
                    <p className="mt-1 text-xl font-black text-indigo-950">
                      {instructions.bank_account_number}
                    </p>
                    <div className="mt-3">
                      <CopyButton value={instructions.bank_account_number} />
                    </div>
                  </div>
                </>
              ) : null}
            </section>
          </div>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-black text-slate-950">
              Submit payment confirmation
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter the transaction reference from Mobile Money or your bank.
              You may also upload a screenshot or PDF receipt.
            </p>

            <form onSubmit={submit} className="mt-7 space-y-5">
              <label className="block">
                <span className="text-sm font-bold text-slate-700">
                  Name of payer
                </span>
                <input
                  required
                  disabled={!canSubmit}
                  value={payerName}
                  onChange={(event) => setPayerName(event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500 disabled:bg-slate-100"
                  placeholder="Name used to make payment"
                />
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">
                  Payment reference
                </span>
                <input
                  disabled={!canSubmit}
                  value={paymentReference}
                  onChange={(event) => setPaymentReference(event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500 disabled:bg-slate-100"
                  placeholder="Example: MP26001ABCD"
                />
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">
                  Payment phone
                </span>
                <input
                  disabled={!canSubmit}
                  value={paymentPhone}
                  onChange={(event) => setPaymentPhone(event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500 disabled:bg-slate-100"
                  placeholder="Example: 0781234567"
                />
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">
                  Payment proof
                </span>
                <span className="mt-2 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center hover:border-blue-400">
                  <Upload className="text-slate-400" />
                  <span className="mt-2 text-sm font-bold text-slate-700">
                    {proof ? proof.name : "Choose image or PDF"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    JPG, PNG, WEBP or PDF — maximum 5 MB
                  </span>
                  <input
                    type="file"
                    disabled={!canSubmit}
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={(event) =>
                      setProof(event.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </span>
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">
                  Additional notes
                </span>
                <textarea
                  disabled={!canSubmit}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={4}
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 disabled:bg-slate-100"
                  placeholder="Optional payment information"
                />
              </label>

              {payment.manual_payment.proof_url ? (
                <a
                  href={payment.manual_payment.proof_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex font-bold text-blue-600 hover:text-blue-800"
                >
                  View submitted payment proof
                </a>
              ) : null}

              {canSubmit ? (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 font-black text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <LoaderCircle className="size-5 animate-spin" />
                  ) : (
                    <CheckCircle2 size={19} />
                  )}
                  {submitting
                    ? "Submitting payment..."
                    : payment.status === "processing"
                      ? "Update payment information"
                      : "Submit for verification"}
                </button>
              ) : null}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function ManualPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-slate-50">
          <LoaderCircle className="size-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <ManualPaymentContent />
    </Suspense>
  );
}
