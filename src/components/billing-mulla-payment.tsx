"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  LoaderCircle,
  Smartphone,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";

import { getApiErrorMessage } from "@/lib/api";
import {
  checkPhone,
  type MullaPayment,
  type MullaProvider,
  providerNames,
} from "@/lib/mulla-payment";
import {
  downloadPaymentReceipt,
  getMullaPayment,
  startMullaPayment,
} from "@/services/billing.service";
import type { BillingInvoice } from "@/types/billing";

type Props = {
  businessId: string;
  invoice: BillingInvoice;
  /** Called with false when Mobile Money collection is switched off. */
  onAvailable: (available: boolean) => void;
  onSettled: () => void;
  onClose: () => void;
};

function rwf(value: string | number): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function MullaPaymentForm({
  businessId,
  invoice,
  onAvailable,
  onSettled,
  onClose,
}: Props) {
  const [providers, setProviders] = useState<MullaProvider[]>([]);
  const [provider, setProvider] = useState<MullaProvider | null>(null);
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState<MullaPayment | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // A ref blocks a second click before React has redrawn the button.
  const locked = useRef(false);

  const refresh = useCallback(async () => {
    const result = await getMullaPayment(businessId, invoice.public_id);
    setProviders(result.providers);
    setProvider((current) => current ?? result.providers[0] ?? null);
    setPayment(result.payment);
    return result;
  }, [businessId, invoice.public_id]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      refresh()
        .then((result) => {
          if (active) {
            onAvailable(
              result.available ||
                result.payment?.status === "pending" ||
                result.payment?.status === "successful",
            );
          }
        })
        .catch(() => {
          if (active) onAvailable(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [refresh, onAvailable]);

  const pending = payment?.status === "pending";
  const paid = payment?.status === "successful";

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => {
      // A failed check is not a failed payment. Try again on the next turn.
      refresh().catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [pending, refresh]);

  useEffect(() => {
    if (paid) onSettled();
  }, [paid, onSettled]);

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (locked.current || !provider) return;

    const problem = checkPhone(provider, phone);
    if (problem) {
      setError(problem);
      return;
    }

    locked.current = true;
    setSending(true);
    setError("");
    try {
      setPayment(
        await startMullaPayment(businessId, invoice.public_id, {
          provider,
          phone_number: phone,
          amount: Number(invoice.amount_due),
        }),
      );
      setRetrying(false);
    } catch (requestError) {
      // The answer may be lost although the request arrived, so ask the server.
      const latest = await refresh().catch(() => null);
      if (latest?.payment?.status === "pending") {
        setRetrying(false);
      } else {
        setError(
          getApiErrorMessage(requestError, "The payment could not be started."),
        );
      }
    } finally {
      locked.current = false;
      setSending(false);
    }
  }

  async function receipt() {
    if (!payment) return;
    try {
      await downloadPaymentReceipt(
        businessId,
        payment.transaction_id,
        payment.reference,
      );
    } catch {
      setError("The receipt could not be downloaded. Please try again.");
    }
  }

  const reference = payment ? (
    <dl className="mt-4 space-y-2 border-t border-black/10 pt-3 text-[13px]">
      <div className="flex justify-between gap-4">
        <dt>Amount</dt>
        <dd className="font-semibold">{rwf(payment.amount)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="shrink-0">Transaction reference</dt>
        <dd className="break-all text-right font-semibold">
          {payment.reference}
        </dd>
      </div>
      {payment.gateway_reference ? (
        <div className="flex justify-between gap-4">
          <dt className="shrink-0">Mobile Money reference</dt>
          <dd className="break-all text-right font-semibold">
            {payment.gateway_reference}
          </dd>
        </div>
      ) : null}
    </dl>
  ) : null;

  const errorNotice = error ? (
    <p
      role="alert"
      className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700"
    >
      {error}
    </p>
  ) : null;

  if (pending) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900"
      >
        <div className="flex items-start gap-3">
          <Clock3 className="mt-0.5 shrink-0" size={20} />
          <div>
            <p className="font-black">
              {payment.confirming
                ? "Checking your payment"
                : "Approve the payment on your phone"}
            </p>
            <p className="mt-1 text-sm leading-5">
              {payment.confirming
                ? "We are confirming this request with the provider. Do not pay again. This can take some minutes."
                : `Enter your ${providerNames[payment.provider]} PIN on your phone. This page updates by itself.`}
            </p>
          </div>
        </div>
        {reference}
        <p className="mt-4 flex items-center gap-2 text-xs font-semibold">
          <LoaderCircle className="animate-spin" size={14} />
          Waiting for confirmation. You can close this window safely.
        </p>
      </div>
    );
  }

  if (paid) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-black">Payment received</p>
              <p className="mt-1 text-sm leading-5">
                {payment.needs_review
                  ? "Your money arrived, but this invoice changed while you were paying. Contact support with the reference below. Do not pay again."
                  : "Your invoice is paid. Thank you."}
              </p>
            </div>
          </div>
          {reference}
        </div>
        {errorNotice}
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void receipt()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-black text-slate-700"
          >
            <Download size={17} />
            Download receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-black text-white"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  if (payment && !retrying) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-black">
                {payment.status === "expired"
                  ? "Payment expired"
                  : "Payment failed"}
              </p>
              <p className="mt-1 text-sm leading-5">
                {payment.failure_message ??
                  "The payment could not be completed."}
              </p>
            </div>
          </div>
          {reference}
        </div>
        {providers.length ? (
          <button
            type="button"
            onClick={() => {
              setError("");
              setRetrying(true);
            }}
            className="h-11 w-full rounded-xl bg-blue-600 px-5 text-sm font-black text-white"
          >
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void pay(event)} className="space-y-4">
      <fieldset disabled={sending}>
        <legend className="text-sm font-black text-slate-700">
          Mobile Money provider
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {providers.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={provider === option}
              onClick={() => {
                setProvider(option);
                setError("");
              }}
              className={`min-w-0 rounded-2xl border p-4 text-left text-sm font-black text-slate-950 ${
                provider === option
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200"
              }`}
            >
              {providerNames[option]}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="text-sm font-black text-slate-700">
          Mobile Money phone
        </span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          disabled={sending}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder={provider === "AIRTEL_RW" ? "073 000 0000" : "078 000 0000"}
          className="mt-2 h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-500"
        />
      </label>

      {errorNotice}

      <button
        type="submit"
        disabled={sending || !provider}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-black text-white disabled:opacity-60"
      >
        {sending ? (
          <LoaderCircle className="animate-spin" size={17} />
        ) : (
          <Smartphone size={17} />
        )}
        {sending ? "Sending request..." : `Pay Now ${rwf(invoice.amount_due)}`}
      </button>
    </form>
  );
}
