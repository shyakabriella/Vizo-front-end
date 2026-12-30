"use client";

import { type FormEvent, useState } from "react";

import { checkPhone, type MullaProvider, providerNames } from "@/lib/mulla-payment";
import type { MobileMoney } from "../shared/schemas";
import { Field, Notice, styles } from "../shared/ui";

const networks = Object.entries(providerNames) as [MullaProvider, string][];

/** The customer chooses a network and a number, then approves on that phone. */
export function MobileMoneyForm({ name, amount, busy, retry, note = "We register it within 24 hours after payment. The name is not reserved until it is registered. If we cannot register it, we send your money back.", onPay }: { name: string; amount: string; busy: boolean; retry: boolean; note?: string; onPay: (provider: MullaProvider, phone: string) => void }) {
  const [provider, setProvider] = useState<MullaProvider>("MTN_RW");
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = checkPhone(provider, phone);
    setProblem(found ?? "");
    if (!found) onPay(provider, phone);
  }

  return <form onSubmit={submit} noValidate className="max-w-md space-y-4 rounded-xl border border-slate-200 p-4">
    <fieldset className="space-y-2"><legend className="text-sm font-medium text-slate-800">Pay with</legend>
      <div className="grid grid-cols-2 gap-2">{networks.map(([value, label]) => <label key={value} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm ${provider === value ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-900" : "border-slate-300 text-slate-700"}`}>
        <input type="radio" name="network" value={value} checked={provider === value} onChange={() => { setProvider(value); setProblem(""); }} />{label}</label>)}</div></fieldset>
    <Field label="Mobile Money number" hint="This phone receives the payment request.">{(id, hint) => <input id={id} aria-describedby={hint} aria-invalid={Boolean(problem)} type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder={provider === "MTN_RW" ? "078 000 0000" : "073 000 0000"} className={styles.input} value={phone} onChange={(event) => setPhone(event.target.value)} />}</Field>
    {problem && <p role="alert" className="text-sm font-semibold text-red-700">{problem}</p>}
    <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending request…" : `${retry ? "Try again: pay" : "Pay"} ${amount}`}</button>
    <p className="text-xs text-slate-600">You pay {amount} for <strong className="break-all">{name}</strong>. {note}</p>
  </form>;
}

export function MobileMoneyStatus({ payment }: { payment: MobileMoney }) {
  const network = providerNames[payment.provider as MullaProvider] ?? "Mobile Money";
  if (payment.status === "successful") return payment.confirming ? <Notice tone="warning">Your money arrived, but Vizo must check this payment. Do not pay again. Contact Vizo support with your order reference.</Notice> : null;
  if (payment.status !== "pending") return <Notice tone="warning">{payment.message ?? "The payment was not completed."} {payment.can_retry ? "You can try again below." : ""}</Notice>;
  return <Notice><p className="font-semibold">{payment.confirming ? "Checking your payment" : "Approve the payment on your phone"}</p>
    <p className="mt-1">{payment.confirming ? "We are confirming this request with the provider. Do not pay again. This can take some minutes." : `Enter your ${network} PIN on your phone. This page updates by itself.`}</p></Notice>;
}
