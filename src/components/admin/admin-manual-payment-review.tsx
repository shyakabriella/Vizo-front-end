"use client";

import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  LoaderCircle,
  X,
  XCircle,
} from "lucide-react";
import { useState } from "react";

import { getApiErrorMessage } from "@/lib/api";
import {
  approveAdminManualPayment,
  getAdminManualPayment,
  rejectAdminManualPayment,
} from "@/services/admin-billing.service";
import type {
  AdminManualPaymentReview,
  AdminPaymentTransaction,
} from "@/types/admin-billing";

function money(value: string | number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function detail(label: string, value?: string | null) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 break-words font-bold text-slate-800">
        {value || "—"}
      </dd>
    </div>
  );
}

export function AdminManualPaymentReviewButton({
  transaction,
  onReviewed,
}: {
  transaction: AdminPaymentTransaction;
  onReviewed: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [payment, setPayment] = useState<AdminManualPaymentReview | null>(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState<"approve" | "reject" | null>(
    null,
  );
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const isManual = transaction.provider === "manual";

  async function openReview() {
    try {
      setOpen(true);
      setLoading(true);
      setError("");
      setPayment(await getAdminManualPayment(transaction.public_id));
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Unable to load payment details."),
      );
    } finally {
      setLoading(false);
    }
  }

  async function approve() {
    if (!payment) return;

    if (
      !window.confirm(
        `Approve payment ${payment.reference} for ${money(
          payment.amount,
          payment.currency,
        )}?`,
      )
    ) {
      return;
    }

    try {
      setProcessing("approve");
      setError("");

      await approveAdminManualPayment(payment.public_id, note.trim());

      setOpen(false);
      onReviewed();
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Unable to approve the payment."),
      );
    } finally {
      setProcessing(null);
    }
  }

  async function reject() {
    if (!payment) return;

    if (!reason.trim()) {
      setError("Enter a reason before rejecting the payment.");
      return;
    }

    if (!window.confirm(`Reject payment ${payment.reference}?`)) {
      return;
    }

    try {
      setProcessing("reject");
      setError("");

      await rejectAdminManualPayment(payment.public_id, reason.trim());

      setOpen(false);
      onReviewed();
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Unable to reject the payment."),
      );
    } finally {
      setProcessing(null);
    }
  }

  if (!isManual) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void openReview()}
        className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-black text-blue-700 transition hover:bg-blue-100"
      >
        <FileSearch size={15} />
        Review
      </button>

      {open ? (
        <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-3xl rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5 sm:p-6">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-blue-600">
                  Manual payment review
                </p>
                <h2 className="mt-1 text-xl font-black text-slate-950">
                  {transaction.reference}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-10 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            {loading ? (
              <div className="grid min-h-72 place-items-center">
                <LoaderCircle className="size-8 animate-spin text-blue-600" />
              </div>
            ) : payment ? (
              <div className="p-5 sm:p-6">
                {error ? (
                  <div className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle className="size-5 shrink-0" />
                    {error}
                  </div>
                ) : null}

                <div className="rounded-2xl bg-slate-950 p-5 text-white">
                  <p className="text-sm text-slate-400">Amount submitted</p>
                  <p className="mt-1 text-3xl font-black">
                    {money(payment.amount, payment.currency)}
                  </p>
                  <p className="mt-3 text-sm text-slate-300">
                    {payment.business.name} ·{" "}
                    {payment.invoice?.plan_name ?? "Subscription"}
                  </p>
                </div>

                <dl className="mt-6 grid gap-5 rounded-2xl border border-slate-200 p-5 sm:grid-cols-2">
                  {detail("Payer", payment.manual_payment.payer_name)}
                  {detail(
                    "Payment reference",
                    payment.manual_payment.payment_reference,
                  )}
                  {detail(
                    "Payment phone",
                    payment.manual_payment.payment_phone,
                  )}
                  {detail("Invoice", payment.invoice?.invoice_number)}
                  {detail("Owner email", payment.business.owner_email)}
                  {detail("Submitted", payment.manual_payment.submitted_at)}
                </dl>

                {payment.manual_payment.notes ? (
                  <div className="mt-5 rounded-2xl bg-slate-50 p-5">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Customer notes
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {payment.manual_payment.notes}
                    </p>
                  </div>
                ) : null}

                {payment.manual_payment.proof_url ? (
                  <a
                    href={payment.manual_payment.proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-black text-blue-700"
                  >
                    <ExternalLink size={17} />
                    Open payment proof
                  </a>
                ) : (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    No payment file was uploaded. Verify the payment reference
                    carefully.
                  </div>
                )}

                {payment.status === "processing" ? (
                  <div className="mt-7 grid gap-5 lg:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-200 p-5">
                      <label className="text-sm font-black text-slate-800">
                        Approval note
                      </label>
                      <textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        rows={3}
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        placeholder="Optional internal approval note"
                      />

                      <button
                        type="button"
                        disabled={processing !== null}
                        onClick={() => void approve()}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-black text-white disabled:opacity-60"
                      >
                        {processing === "approve" ? (
                          <LoaderCircle className="size-5 animate-spin" />
                        ) : (
                          <CheckCircle2 size={18} />
                        )}
                        Approve payment
                      </button>
                    </div>

                    <div className="rounded-2xl border border-red-200 p-5">
                      <label className="text-sm font-black text-slate-800">
                        Rejection reason
                      </label>
                      <textarea
                        required
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        rows={3}
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-500"
                        placeholder="Explain why the payment is rejected"
                      />

                      <button
                        type="button"
                        disabled={processing !== null}
                        onClick={() => void reject()}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-black text-white disabled:opacity-60"
                      >
                        {processing === "reject" ? (
                          <LoaderCircle className="size-5 animate-spin" />
                        ) : (
                          <XCircle size={18} />
                        )}
                        Reject payment
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-7 rounded-2xl bg-slate-100 p-5 text-sm font-bold text-slate-700">
                    This payment has already been reviewed. Current status:{" "}
                    {payment.status}.
                  </div>
                )}
              </div>
            ) : (
              <div className="min-h-64 p-6">
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
                  {error || "Unable to load payment."}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
