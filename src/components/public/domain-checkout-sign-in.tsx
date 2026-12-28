"use client";

import { Check, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { GoogleSignIn, googleEnabled } from "@/components/auth/google-sign-in";
import { afterCheckoutSignIn, authPath, domainsEnabled } from "@/features/vizo-domains/shared/purchase";
import { useAuth } from "@/hooks/use-auth";
import { usd, useCart } from "@/lib/domain-cart";
import type { DomainPrice } from "@/lib/domain-prices";

const steps = ["Cart", "Sign in", "Details and payment"];

/** The step between the cart and the customer dashboard. Signed-in customers never see it. */
export function DomainCheckoutSignIn({ prices }: { prices: Record<string, DomainPrice> }) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const items = useCart().flatMap((name) => {
    const price = prices[name.slice(name.indexOf(".") + 1)];
    return price ? [{ name, price }] : [];
  });

  useEffect(() => {
    if (!isLoading && user) router.replace(afterCheckoutSignIn);
  }, [isLoading, router, user]);

  return (
    <main className="min-h-[80vh] bg-[#f6f8fb] px-5 pb-20 pt-32 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <ol aria-label="Checkout steps" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm">
          {steps.map((step, index) => (
            <li key={step} aria-current={index === 1 ? "step" : undefined} className={`flex items-center gap-2 ${index === 1 ? "font-bold text-slate-950" : "text-slate-600"}`}>
              <span aria-hidden="true" className={`grid size-7 place-items-center rounded-full text-xs font-bold ${index === 0 ? "bg-emerald-100 text-emerald-800" : index === 1 ? "bg-teal-700 text-white" : "bg-slate-200 text-slate-700"}`}>
                {index === 0 ? <Check className="size-4" strokeWidth={3} /> : index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 md:grid-cols-[1.2fr_1fr]">
          <section className="min-w-0 p-6 sm:p-10">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Sign in to continue</h1>
            <p className="mt-3 leading-7 text-slate-600">
              Your account is where you pay for your domains and manage them. New here? {googleEnabled ? "Google creates your account in one step." : "Creating an account is free."}
            </p>
            {isLoading || user ? (
              <p role="status" className="mt-8 text-sm text-slate-600">Opening your checkout…</p>
            ) : (
              <>
                <GoogleSignIn customer={domainsEnabled} onDone={() => router.replace(afterCheckoutSignIn)} />
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Link href={authPath("/login", afterCheckoutSignIn)} className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 transition hover:border-teal-700 hover:text-teal-800">Sign in with email</Link>
                  <Link href={authPath("/register", afterCheckoutSignIn)} className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 transition hover:border-teal-700 hover:text-teal-800">Create account</Link>
                </div>
              </>
            )}
            <p className="mt-8 flex items-center gap-2 text-xs text-slate-600">
              <LockKeyhole aria-hidden="true" className="size-4 shrink-0" />
              No business on Vizo is needed. Nothing is charged at this step.
            </p>
          </section>

          <section aria-labelledby="checkout-cart" className="border-t border-slate-200 bg-slate-50 p-6 sm:p-10 md:border-l md:border-t-0">
            <div className="flex items-center justify-between">
              <h2 id="checkout-cart" className="font-bold text-slate-950">Your cart</h2>
              <Link href="/cart" className="text-sm font-semibold text-teal-800 underline underline-offset-4">Edit</Link>
            </div>
            {items.length === 0 ? <p className="mt-4 text-sm text-slate-600">Your cart is empty.</p> : (
              <dl className="mt-5 space-y-3 text-sm">
                {items.map(({ name, price }) => <div key={name} className="flex justify-between gap-4"><dt className="min-w-0 break-all text-slate-800">{name}</dt><dd className="font-semibold text-slate-950">{usd(price.first)}</dd></div>)}
                <div className="flex justify-between border-t border-slate-200 pt-4 text-base font-bold text-slate-950"><dt>Estimated total</dt><dd>{usd(items.reduce((sum, item) => sum + item.price.first, 0))}</dd></div>
              </dl>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
