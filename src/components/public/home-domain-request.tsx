"use client";

import Image from "next/image";
import { type FormEvent, useEffect, useRef, useState } from "react";

import type { DomainResult } from "@/lib/domain-check";

import motion from "./home-domain-request.module.css";

const order = (name: string) =>
  `https://wa.me/250782667888?text=${encodeURIComponent(`Hello Vizo, I would like to register ${name}. Please send me the price.`)}`;

const labels = {
  available: ["Available", "bg-emerald-100 text-emerald-800"],
  taken: ["Already taken", "bg-slate-200 text-slate-700"],
  unknown: ["Could not check", "bg-amber-100 text-amber-900"],
} as const;

const badges = [
  [".com", "left-4 top-6 bg-white text-slate-950", "0s"],
  [".rw", "right-5 top-16 bg-teal-400 text-[#06121d]", "-1.2s"],
  [".africa", "bottom-28 left-6 bg-[#10104b] text-white", "-2.4s"],
  [".store", "bottom-10 right-6 bg-white text-slate-950", "-3.4s"],
] as const;
const endings = [".com", ".rw", ".co.rw", ".org", ".africa", ".store"];
const examples = ["mybusiness.com", "kigalicoffee.rw", "mysalon.co.rw", "myshop.store", "mybrand.africa"];

/** Types example names into the empty search box, once through the list. */
function typeExamples(input: HTMLInputElement) {
  let word = 0;
  let length = 0;
  let step = 1;
  const timer = window.setInterval(() => {
    if (document.activeElement === input || input.value) return;
    length += step;
    input.placeholder = examples[word].slice(0, Math.min(length, examples[word].length)) || " ";
    if (length > examples[word].length + 14) {
      if (word === examples.length - 1) window.clearInterval(timer);
      step = -1;
      length = examples[word].length;
    } else if (length === 0) {
      step = 1;
      word += 1;
    }
  }, 90);
  return () => window.clearInterval(timer);
}

/** Live availability from the public registries. Orders are completed by the team until online payment opens. */
export function HomeDomainRequest() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<DomainResult[]>([]);
  const latest = useRef(0);
  const section = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const element = section.current;
    const box = input.current;
    if (!element || !box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop = () => {};
    element.dataset.motion = "wait";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.motion = "in";
      stop = typeExamples(box);
      observer.disconnect();
    }, { threshold: 0.15 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      stop();
    };
  }, []);

  function chooseEnding(ending: string) {
    const label = name.trim().split(".")[0];
    setName(label + ending);
    input.current?.focus();
    if (!label) window.requestAnimationFrame(() => input.current?.setSelectionRange(0, 0));
  }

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
      ref={section}
      id="find-a-domain"
      aria-labelledby="home-domains"
      className={`${motion.section} scroll-mt-6 overflow-hidden bg-gradient-to-br from-[#eefaf7] via-white to-[#eef1fb] px-5 py-16 sm:px-8 lg:px-12 lg:py-24`}
    >
      <div className="mx-auto grid max-w-[1400px] items-start gap-12 lg:grid-cols-2 lg:gap-16">
        <div className={`${motion.fromLeft} relative order-2 lg:order-1`}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-2xl shadow-slate-900/20 lg:aspect-square lg:max-h-[600px] lg:w-full">
            <Image
              src="/domain-search-team.webp"
              alt="Two people working together at a computer"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className={`${motion.photo} object-cover`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050816]/50 via-transparent to-transparent" />
          </div>
          <div aria-hidden="true">
            {badges.map(([text, place, delay]) => (
              <span
                key={text}
                className={`${motion.float} absolute rounded-full px-5 py-2.5 text-base font-bold shadow-xl sm:text-lg ${place}`}
                style={{ animationDelay: delay }}
              >
                {text}
              </span>
            ))}
          </div>
        </div>

        <div className={`${motion.fromRight} order-1 min-w-0 lg:order-2 lg:pt-14`}>
          <p className="text-sm font-semibold text-teal-700">Vizo Domains</p>
          <h2
            id="home-domains"
            className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl lg:text-5xl"
          >
            Find your perfect domain name
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
            Your name on the internet starts here. Search now and see in seconds
            if it is available.
          </p>

          <form
            onSubmit={search}
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10 transition focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-100"
          >
            <label htmlFor="domain-search" className="sr-only">
              Domain name
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                ref={input}
                id="domain-search"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={80}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                placeholder="mybusiness.com"
                className="h-14 w-full min-w-0 rounded-xl sm:flex-1 bg-transparent px-4 text-lg text-slate-950 outline-none placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 text-base font-semibold text-white transition hover:bg-teal-800 disabled:opacity-80"
              >
                {busy ? (
                  <span
                    aria-hidden="true"
                    className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                ) : null}
                {busy ? "Checking…" : "Check availability"}
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {endings.map((ending) => (
              <button
                key={ending}
                type="button"
                onClick={() => chooseEnding(ending)}
                aria-label={`Use the ending ${ending}`}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-teal-600 hover:text-teal-700"
              >
                {ending}
              </button>
            ))}
          </div>

          <div aria-live="polite" className="mt-6">
            {error ? (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </p>
            ) : null}
            {busy ? (
              <div aria-hidden="true" className="space-y-2">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className={`${motion.loading} h-14 rounded-xl`} />
                ))}
              </div>
            ) : null}
            {results.length > 0 ? (
              <>
                <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {results.map((result, index) => {
                    const [label, tone] = labels[result.status];
                    return (
                      <li
                        key={result.name}
                        className={`${motion.result} flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3`}
                        style={{ animationDelay: `${index * 70}ms` }}
                      >
                        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="break-all font-semibold text-slate-950">
                            {result.name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}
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
                            className="inline-flex h-10 items-center rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition hover:bg-teal-800"
                          >
                            Order on WhatsApp
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-sm text-slate-600">
                  Availability comes from the domain registries and can change.
                  We confirm the name and price before you pay. Online payment
                  is coming soon.
                </p>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
