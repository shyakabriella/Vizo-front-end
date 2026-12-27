"use client";

import { type FormEvent, useRef, useState } from "react";

import type { DomainResult } from "@/lib/domain-check";

const order = (name: string) =>
  `https://wa.me/250782667888?text=${encodeURIComponent(`Hello Vizo, I would like to register ${name}. Please send me the price.`)}`;

const labels = {
  available: ["Available", "bg-emerald-100 text-emerald-800"],
  taken: ["Already taken", "bg-slate-200 text-slate-700"],
  unknown: ["Could not check", "bg-amber-100 text-amber-900"],
} as const;

/** Live availability from the public registries. Orders are completed by the team until online payment opens. */
export function HomeDomainRequest() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<DomainResult[]>([]);
  const latest = useRef(0);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const run = ++latest.current;
    setBusy(true);
    setError("");
    setResults([]);
    try {
      const response = await fetch(`/api/domain-check?name=${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(15_000) });
      const body = (await response.json()) as { results?: DomainResult[]; message?: string };
      if (run !== latest.current) return;
      if (response.ok && body.results) setResults(body.results);
      else setError(body.message ?? "The search did not work. Please try again.");
    } catch {
      if (run === latest.current) setError("The search did not work. Please try again.");
    } finally {
      if (run === latest.current) setBusy(false);
    }
  }

  return (
    <section
      id="find-a-domain"
      aria-labelledby="home-domains"
      className="scroll-mt-6 bg-[#f5f7fa] px-5 py-16 sm:px-8 lg:px-12 lg:py-20"
    >
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <p className="text-sm font-semibold text-teal-700">Vizo Domains</p>
          <h2
            id="home-domains"
            className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl"
          >
            Find your domain name
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Type a name to see if it is available. You do not need a business
            listing or a Vizo website.
          </p>
        </div>

        <form
          onSubmit={search}
          className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="domain-search"
              className="text-sm font-semibold text-slate-800"
            >
              Domain name
            </label>
            <input
              id="domain-search"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder="mybusiness.com"
              className="mt-2 h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition placeholder:text-slate-500 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 items-center justify-center rounded-md bg-teal-700 px-7 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-70"
          >
            {busy ? "Checking…" : "Check availability"}
          </button>
        </form>

        <div aria-live="polite" className="mt-6">
          {error ? (
            <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          ) : null}
          {results.length > 0 ? (
            <>
              <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
                {results.map((result) => {
                  const [label, tone] = labels[result.status];
                  return (
                    <li
                      key={result.name}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block break-all font-semibold text-slate-950">
                          {result.name}
                        </span>
                        <span
                          className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}
                        >
                          {label}
                        </span>
                      </span>
                      {result.status === "available" ? (
                        <a
                          href={order(result.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Order ${result.name} on WhatsApp`}
                          className="inline-flex h-10 items-center rounded-md bg-teal-700 px-5 text-sm font-semibold text-white transition hover:bg-teal-800"
                        >
                          Order on WhatsApp
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-sm text-slate-600">
                Availability comes from the domain registries and can change. We
                confirm the name and price before you pay. Online payment is
                coming soon.
              </p>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
