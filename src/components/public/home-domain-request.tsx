"use client";

import { Check, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";

import { addToCart, cartLimit, usd, useCart } from "@/lib/domain-cart";
import { completion, type DomainResult, type DomainStatus, knownEnding, matchingExtensions, similarNames, splitDomain } from "@/lib/domain-names";
import type { DomainPrice } from "@/lib/domain-prices";

import motion from "./home-domain-request.module.css";

const ask = (name: string) =>
  `https://wa.me/250782667888?text=${encodeURIComponent(`Hello Vizo, I would like to register ${name}. Please send me the price.`)}`;

const examples = ["mybusiness.com", "kigalicoffee.rw", "mysalon.co.rw", "myshop.store", "mybrand.online"];
const endings = [".com", ".rw", ".net", ".org", ".online", ".store"];
const facts = ["Live answers from the registries", "No business listing needed", "Clear price, with the renewal price shown"];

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

type Answers = Record<string, Record<string, DomainStatus>>;

type Prices = Record<string, DomainPrice>;
const endingOf = (name: string) => name.slice(name.indexOf(".") + 1);

function BuyButton({ name, prices, large = false }: { name: string; prices: Prices; large?: boolean }) {
  const cart = useCart();
  const shape = `inline-flex shrink-0 items-center justify-center rounded-lg text-sm font-semibold transition ${large ? "h-11 px-5" : "h-9 px-4"}`;
  if (!prices[endingOf(name)]) return <a href={ask(name)} target="_blank" rel="noopener noreferrer" aria-label={`Ask the price of ${name} on WhatsApp`} className={`${shape} border border-slate-300 text-slate-700 hover:border-teal-700 hover:text-teal-800`}>Ask price</a>;
  if (cart.includes(name)) return <Link href="/cart" aria-label={`${name} is in your cart. View cart`} className={`${shape} gap-1.5 bg-emerald-100 text-emerald-900 hover:bg-emerald-200`}><Check aria-hidden="true" className="size-4" />View cart</Link>;
  return <button type="button" disabled={cart.length >= cartLimit} onClick={() => addToCart(name)} aria-label={`Add ${name} to cart`} className={`${shape} disabled:opacity-50 ${large ? "bg-teal-700 text-white hover:bg-teal-800" : "border border-teal-700 text-teal-800 hover:bg-teal-700 hover:text-white"}`}>Add to cart</button>;
}

function Price({ name, prices, large = false }: { name: string; prices: Prices; large?: boolean }) {
  const price = prices[endingOf(name)];
  if (!price) return null;
  return <span className="block text-right leading-tight">
    <span className={`block font-bold text-slate-950 ${large ? "text-xl" : "text-base"}`}>{usd(price.first)}</span>
    <span className="block text-xs text-slate-600">{price.renewal === price.first ? "per year" : `then ${usd(price.renewal)}/yr`}</span>
  </span>;
}

function Row({ name, status, index, prices }: { name: string; status?: DomainStatus; index: number; prices: Prices }) {
  const dot = name.indexOf(".");
  const price = prices[endingOf(name)];
  return (
    <li className={`${motion.row} flex min-h-14 items-center justify-between gap-3 px-4 py-2 sm:px-5`} style={{ animationDelay: `${index * 35}ms` }}>
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={`grid size-6 shrink-0 place-items-center rounded-full ${status === "available" ? "bg-emerald-100 text-emerald-700" : status ? "bg-slate-100 text-slate-500" : motion.checking}`}
        >
          {status === "available" ? <Check className="size-3.5" strokeWidth={3} /> : status === "taken" ? <X className="size-3.5" strokeWidth={3} /> : status ? "?" : null}
        </span>
        <span className={`min-w-0 break-all ${status === "taken" ? "text-slate-500" : "text-slate-950"}`}>
          {name.slice(0, dot)}
          <strong className="font-bold">{name.slice(dot)}</strong>
          {status === "available" && price ? (
            <span className="block break-normal text-xs leading-5 text-slate-600 sm:hidden">
              <strong className="text-sm text-slate-950">{usd(price.first)}</strong>{" "}
              {price.renewal === price.first ? "per year" : `then ${usd(price.renewal)}/yr`}
            </span>
          ) : null}
        </span>
      </span>
      {status === "available" ? (
        <span className="flex shrink-0 items-center gap-3 sm:gap-5">
          <span className="hidden sm:block"><Price name={name} prices={prices} /></span>
          <BuyButton name={name} prices={prices} />
        </span>
      ) : (
        <span className="shrink-0 text-sm text-slate-600">
          {status === "taken" ? "Taken" : status === "unknown" ? "Could not check" : "Checking…"}
        </span>
      )}
    </li>
  );
}

/** Live search from the public registries, with prices and a cart. */
export function HomeDomainRequest({ prices }: { prices: Prices }) {
  const cart = useCart();
  const [text, setText] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [problem, setProblem] = useState<{ label: string; message: string } | null>(null);
  const [onlyFree, setOnlyFree] = useState(false);
  const section = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<{ label: string; controller: AbortController } | null>(null);

  const { label, ending, valid } = splitDomain(text);
  const known = answers[label];
  const ghost = completion(text);
  const failed = problem?.label === label ? problem.message : "";

  const check = useCallback(async (wanted: string) => {
    if (request.current?.label === wanted) return;
    request.current?.controller.abort();
    const mine = { label: wanted, controller: new AbortController() };
    request.current = mine;
    const timer = window.setTimeout(() => mine.controller.abort(), 15_000);
    let message = "The search did not work. Please try again.";
    try {
      const response = await fetch(`/api/domain-check?name=${encodeURIComponent(wanted)}`, { signal: mine.controller.signal });
      const body = (await response.json()) as { results?: DomainResult[]; message?: string };
      if (response.ok && body.results) {
        const found = Object.fromEntries(body.results.map((item) => [item.name, item.status]));
        message = "";
        setAnswers((previous) => ({ ...previous, [wanted]: found }));
      } else {
        message = body.message ?? message;
      }
    } catch {
      // Reported below, unless a newer search replaced this one.
    } finally {
      window.clearTimeout(timer);
      if (request.current === mine) {
        request.current = null;
        setProblem(message ? { label: wanted, message } : null);
      }
    }
  }, []);

  // Search by itself shortly after the visitor stops typing.
  useEffect(() => {
    if (!valid || label.length < 3 || known || failed) return;
    const timer = window.setTimeout(() => void check(label), 450);
    return () => window.clearTimeout(timer);
  }, [check, failed, known, label, valid]);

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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (valid && (!known || Object.values(known).includes("unknown"))) void check(label);
  }

  function complete(event: KeyboardEvent<HTMLInputElement>) {
    const box = event.currentTarget;
    if (event.key !== "ArrowRight" || !ghost || box.selectionStart !== text.length || box.selectionEnd !== text.length) return;
    event.preventDefault();
    setText(text + ghost);
  }

  function chooseEnding(value: string) {
    setText(label + value);
    input.current?.focus();
    if (!label) window.requestAnimationFrame(() => input.current?.setSelectionRange(0, 0));
  }

  const names = matchingExtensions(ending).map((item) => `${label}.${item}`);
  const [main, ...others] = names;
  const visible = (name: string) => !onlyFree || !known || known[name] === "available";
  const rows = others.filter(visible);
  const ideas = known ? similarNames(label).filter((name) => known[name] === "available") : [];
  const free = known ? names.filter((name) => known[name] === "available").length : 0;
  const open = valid && (label.length >= 3 || Boolean(known));
  const mainStatus = known?.[main];

  return (
    <section
      ref={section}
      id="find-a-domain"
      aria-labelledby="home-domains"
      className={`${motion.section} scroll-mt-6 overflow-hidden border-b border-slate-200 bg-[#f6f8fb] px-5 py-16 sm:px-8 lg:px-12 lg:py-24`}
    >
      <div className="mx-auto grid max-w-[1400px] items-start gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className={`${motion.fromLeft} relative order-2 lg:order-1`}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl shadow-slate-900/15 lg:aspect-auto lg:h-[620px]">
            <Image
              src="/domain-search-team.webp"
              alt="Two people working together at a computer"
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className={`${motion.photo} object-cover`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050816]/90 via-[#050816]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
              <p className="flex items-center gap-3 text-sm font-semibold text-teal-300">
                <span aria-hidden="true" className={`${motion.pulse} size-2.5 rounded-full bg-teal-400`} />
                Vizo Domains
              </p>
              <p className="mt-3 max-w-sm text-2xl font-bold leading-snug sm:text-3xl">
                A good name is the start of every business online.
              </p>
            </div>
          </div>
        </div>

        <div className={`${motion.fromRight} order-1 min-w-0 lg:order-2 lg:pt-4`}>
          <h2
            id="home-domains"
            className="text-balance text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-5xl"
          >
            Find your perfect domain name
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
            Start typing. We check every ending while you write.
          </p>

          <form
            onSubmit={submit}
            className="mt-8 flex flex-col gap-2 rounded-xl border border-slate-300 bg-white p-2 shadow-lg shadow-slate-900/5 transition focus-within:border-teal-700 focus-within:ring-4 focus-within:ring-teal-100 sm:flex-row"
          >
            <label htmlFor="domain-search" className="sr-only">
              Domain name
            </label>
            <div className="relative flex min-w-0 items-center sm:flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-4 size-5 text-slate-500" />
              {ghost && text.length <= 18 ? (
                <span aria-hidden="true" className="pointer-events-none absolute left-12 whitespace-pre text-base text-slate-500">
                  <span className="invisible">{text}</span>
                  {ghost}
                </span>
              ) : null}
              <input
                ref={input}
                id="domain-search"
                type="text"
                inputMode="url"
                enterKeyHint="search"
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setProblem(null);
                }}
                onKeyDown={complete}
                required
                maxLength={80}
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby="domain-status"
                placeholder="mybusiness.com"
                className="relative h-14 w-full min-w-0 rounded-lg bg-transparent pl-12 pr-11 text-base text-slate-950 outline-none placeholder:text-slate-500"
              />
              {text ? (
                <button
                  type="button"
                  aria-label="Clear the search"
                  onClick={() => {
                    setText("");
                    input.current?.focus();
                  }}
                  className="absolute right-1 grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </div>
            <button
              type="submit"
              className="inline-flex h-14 shrink-0 items-center justify-center rounded-lg bg-teal-700 px-8 text-base font-semibold text-white transition hover:bg-teal-800"
            >
              Search
            </button>
          </form>

          <p id="domain-status" aria-live="polite" className="sr-only">
            {open && known ? `${main} is ${mainStatus === "available" ? "available" : mainStatus === "taken" ? "taken" : "not checked"}. ${free} of ${names.length} names are available.` : ""}
          </p>

          {text.trim().length > 1 && !valid ? (
            <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Use letters, numbers and hyphens only. A name cannot start or end with a hyphen.
            </p>
          ) : null}
          {open && !knownEnding(ending) ? (
            <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              We cannot check .{ending} yet. Here are other endings for this name.
            </p>
          ) : null}

          {open && failed ? (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
              {failed}
            </p>
          ) : null}

          {open && !failed ? (
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
              <div
                className={`flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-4 py-4 transition-colors sm:px-5 ${mainStatus === "available" ? "bg-emerald-50" : "bg-slate-50"}`}
              >
                <div className="min-w-0">
                  <p className="break-all text-xl font-bold text-slate-950">{main}</p>
                  <p className={`mt-0.5 text-sm font-semibold ${mainStatus === "available" ? "text-emerald-800" : "text-slate-600"}`}>
                    {mainStatus === "available" ? "Good news, this name is available" : mainStatus === "taken" ? "This name is already taken. Try one below." : mainStatus === "unknown" ? "Could not check this name" : "Checking…"}
                  </p>
                </div>
                {mainStatus === "available" ? <div className="flex items-center gap-4"><Price name={main} prices={prices} large /><BuyButton name={main} prices={prices} large /></div> : mainStatus ? null : <span aria-hidden="true" className={`${motion.checking} h-10 w-28 rounded-lg`} />}
              </div>

              <div className="max-h-[330px] overflow-y-auto" tabIndex={0} role="region" aria-label="Other names">
                {others.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between gap-3 px-4 pt-3 text-sm sm:px-5">
                      <p className="font-semibold text-slate-700">Other endings</p>
                      <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                        <input type="checkbox" checked={onlyFree} onChange={(event) => setOnlyFree(event.target.checked)} className="size-4 accent-teal-700" />
                        Available only
                      </label>
                    </div>
                    <ul className="divide-y divide-slate-100">
                      {rows.map((name, index) => <Row key={name} name={name} status={known?.[name]} index={index} prices={prices} />)}
                    </ul>
                    {rows.length === 0 ? <p className="px-5 py-4 text-sm text-slate-600">No other ending is available for this name.</p> : null}
                  </>
                ) : null}
                {ideas.length > 0 ? (
                  <>
                    <p className="border-t border-slate-200 px-4 pt-3 text-sm font-semibold text-slate-700 sm:px-5">Similar names you can get</p>
                    <ul className="divide-y divide-slate-100">
                      {ideas.map((name, index) => <Row key={name} name={name} status="available" index={index} prices={prices} />)}
                    </ul>
                  </>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
                <p className="max-w-md text-xs leading-5 text-slate-600">Estimated prices in US dollars for one year. The final price is confirmed at checkout.</p>
                {cart.length > 0 ? <Link href="/cart" className="inline-flex h-10 items-center rounded-lg bg-[#10104b] px-5 text-sm font-semibold text-white hover:bg-[#1b1b6b]">View cart ({cart.length})</Link> : null}
              </div>
            </div>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap gap-2">
                {endings.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => chooseEnding(value)}
                    aria-label={`Use the ending ${value}`}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-700 hover:text-teal-800"
                  >
                    {value}
                  </button>
                ))}
              </div>
              <ul className="mt-8 grid gap-3 text-sm text-slate-700">
                {facts.map((fact) => (
                  <li key={fact} className="flex items-center gap-3">
                    <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-teal-100 text-teal-800">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    {fact}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
