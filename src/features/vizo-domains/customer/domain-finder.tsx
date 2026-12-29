"use client";

import { Check, CircleHelp, Search, X } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";

import { whatsappLink } from "@/config/vizo";
import { useAuth } from "@/hooks/use-auth";
import { addToCart, cartLimit, removeFromCart, rwf, useCart } from "@/lib/domain-cart";
import { allExtensions, similarNames, splitDomain } from "@/lib/domain-names";
import { countryName } from "../shared/countries";
import type { Extension } from "../shared/schemas";
import { Badge, Notice, Panel, styles } from "../shared/ui";
import { endingOf, type Line, type LineState } from "./cart-lines";
import { byPopularity, searchLimit } from "./search";
import { clearHistory, rememberSearch, useSearchHistory } from "@/lib/domain-searches";
import type { Offers } from "./use-offers";

const badges: Record<LineState, [string, "success" | "neutral" | "info" | "warning"]> = {
  checking: ["Checking…", "neutral"], ready: ["Available", "success"], no_price: ["Available", "success"], not_sold: ["Not sold online", "neutral"],
  premium: ["Premium name", "neutral"], taken: ["Taken", "neutral"], unknown: ["Could not check", "warning"],
};
export const askVizo = (text: string) => whatsappLink(text);

function explain(line: Line, rule: Extension | undefined): string {
  switch (line.state) {
    case "checking": return "";
    case "taken": return "Somebody already owns this name.";
    case "premium": return "The registry asks a special price for this name. Vizo does not sell it.";
    case "unknown": return "We could not confirm whether this name is free.";
    case "not_sold": return `Vizo does not sell .${endingOf(line.name)} names online yet.`;
    case "no_price": return "Price not available yet. You can keep it in your cart.";
    default: return [rule?.company_required && "A company name is needed.", rule?.countries.length && `Only for owners in ${rule.countries.map(countryName).join(", ")}.`].filter(Boolean).join(" ");
  }
}

export function PriceLines({ price }: { price: Line["price"] }) {
  if (!price) return null;
  return <p className="text-sm text-slate-600"><strong className="text-base text-slate-900">{rwf(price.first)}</strong> for the first year
    <span className="block text-xs">{price.renewal === null ? "Renewal price not available" : `Renewal: ${rwf(price.renewal)} a year`}</span></p>;
}

function CartButton({ line, strong = false }: { line: Line; strong?: boolean }) {
  const cart = useCart();
  if (cart.includes(line.name)) return <span className="flex items-center gap-2">
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800"><Check aria-hidden size={16} />In cart</span>
    <button type="button" className={styles.secondary} aria-label={`Remove ${line.name} from cart`} onClick={() => removeFromCart(line.name)}>Remove</button></span>;
  if (line.state !== "ready" && line.state !== "no_price") return null;
  return <button type="button" className={strong ? styles.primary : styles.secondary} disabled={cart.length >= cartLimit} aria-label={`Add ${line.name} to cart`} onClick={() => addToCart(line.name)}>Add to cart</button>;
}

function Result({ line, rule }: { line: Line; rule: Extension | undefined }) {
  const [label, tone] = badges[line.state];
  const note = explain(line, rule);
  const dot = line.name.indexOf(".");
  return <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4">
    <div className="min-w-0 flex-1 basis-56">
      <h3 className={`break-all text-base ${line.state === "taken" ? "text-slate-600" : "text-slate-900"}`}>{line.name.slice(0, dot)}<strong>{line.name.slice(dot)}</strong></h3>
      {note && <p className="mt-0.5 text-xs text-slate-600">{note}</p>}
      <div className="mt-1"><PriceLines price={line.state === "ready" ? line.price : null} /></div>
    </div>
    <div className="flex flex-wrap items-center gap-3"><Badge label={label} tone={tone} /><CartButton line={line} /></div>
  </li>;
}

/** The first answer: the exact name that the customer asked for. */
function MainResult({ line, rule }: { line: Line; rule: Extension | undefined }) {
  const free = line.state === "ready" || line.state === "no_price";
  const title = free ? "Good news, this name is available" : line.state === "taken" ? "This name is already taken" : line.state === "checking" ? "Checking this name…" : badges[line.state][0];
  return <section aria-label={`Result for ${line.name}`} className={`rounded-2xl border p-5 md:p-6 ${free ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`}>
    <p className={`flex items-center gap-2 text-sm font-semibold ${free ? "text-emerald-800" : "text-slate-700"}`}>
      {free ? <Check aria-hidden size={18} /> : line.state === "taken" ? <X aria-hidden size={18} /> : <CircleHelp aria-hidden size={18} />}{title}</p>
    <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0"><h2 className="break-all text-2xl font-bold text-slate-900">{line.name}</h2>
        <p className="mt-1 text-sm text-slate-700">{line.state === "taken" ? "Choose another ending or one of the similar names below." : explain(line, rule)}</p>
        {line.state === "ready" && <div className="mt-2"><PriceLines price={line.price} /><p className="mt-1 text-xs text-slate-600">Registration period: 1 year. Tax included.</p></div>}</div>
      <CartButton line={line} strong />
    </div>
  </section>;
}

const chip = (on: boolean) => `min-h-10 rounded-full border px-3.5 text-sm font-semibold transition ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-500 hover:text-indigo-700"}`;

/** The search of the customer dashboard. It is always shown, whatever is switched on for selling. */
export function DomainFinder({ initial, offers }: { initial: string | null; offers: Offers }) {
  const { user } = useAuth();
  const account = user?.id ?? "guest";
  const history = useSearchHistory(account);
  const [text, setText] = useState(initial ?? "");
  const [wanted, setWanted] = useState<{ label: string; ending: string | null } | null>(null);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [onlyFree, setOnlyFree] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { settled, registrar, check, checkOf, extensions, sold, line } = offers;

  const search = useCallback((value: string) => {
    const { label, ending, valid } = splitDomain(value.trim().replace(/ +/g, "-"));
    if (!valid) { setWanted(null); setError("Type a name with letters, numbers or hyphens, for example yourbusiness. It needs at least 2 characters."); return; }
    setError("");
    setWanted({ label, ending: ending || null });
    rememberSearch(account, ending ? `${label}.${ending}` : label);
  }, [account]);

  // A name that came with the address is searched at once. It never enters the cart by itself.
  useEffect(() => {
    const timer = initial ? window.setTimeout(() => search(initial), 0) : undefined;
    return () => window.clearTimeout(timer);
  }, [initial, search]);

  const label = wanted?.label ?? "";
  const status = label ? checkOf(label) : undefined;
  useEffect(() => {
    if (!settled || !label || status) return;
    const timer = window.setTimeout(() => void check(label), 0);
    return () => window.clearTimeout(timer);
  }, [check, label, settled, status]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const { label: next } = splitDomain(text.trim().replace(/ +/g, "-"));
    const known = checkOf(next);
    search(text);
    // The same name again: ask for a fresh answer.
    if (known && known.state !== "checking" && next === label) void check(next);
  }

  function repeat(value: string) { setText(value); search(value); input.current?.focus(); }

  // Endings that Vizo sells come first. The others only tell whether the name is free.
  const selling = [...(extensions ?? [])].filter((item) => item.enabled).sort(byPopularity).map((item) => item.extension);
  const endings = [...selling, ...allExtensions.filter((item) => !selling.includes(item))];
  const rule = (name: string) => extensions?.find((item) => item.extension === endingOf(name));
  const asked = wanted?.ending ?? null;
  const known = asked === null || endings.includes(asked);
  const first = asked && known ? asked : chosen[0] ?? endings[0];
  const shown = (chosen.length ? endings.filter((item) => chosen.includes(item)) : endings).filter((item) => item !== first);
  const free = (item: Line) => item.state === "ready" || item.state === "no_price";
  const rows = shown.map((item) => line(`${label}.${item}`)).filter((item) => !onlyFree || free(item));
  const ideas = status?.state === "done" ? similarNames(label).map((name) => line(name, label)).filter(free) : [];
  const main = label ? line(`${label}.${first}`) : null;

  return <div className="space-y-6">
    <section aria-label="Domain search" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <form onSubmit={submit} noValidate className="space-y-3">
        <label htmlFor="domain-search" className="block text-lg font-semibold text-slate-900">Which name do you want?</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input id="domain-search" ref={input} type="text" inputMode="url" enterKeyHint="search" value={text} maxLength={searchLimit} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              placeholder="yourbusiness or yourbusiness.com" aria-describedby="domain-search-help" aria-invalid={Boolean(error)} onChange={(event) => { setText(event.target.value); setError(""); }}
              className="h-14 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-4 text-base text-slate-900 outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100" /></div>
          <button type="submit" className={`${styles.primary} h-14 px-8 text-base`}>Search</button>
        </div>
        <p id="domain-search-help" className="text-sm text-slate-600">Type only the name to check every ending at once. Searching is free and does not reserve the name.</p>
        {error && <Notice tone="danger">{error}</Notice>}
      </form>

      <fieldset className="mt-5"><legend className="text-sm font-semibold text-slate-800">Endings</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" aria-pressed={chosen.length === 0} className={chip(chosen.length === 0)} onClick={() => setChosen([])}>All</button>
          {endings.map((item) => <button key={item} type="button" aria-pressed={chosen.includes(item)} className={chip(chosen.includes(item))}
            onClick={() => setChosen((current) => current.includes(item) ? current.filter((one) => one !== item) : [...current, item])}>.{item}</button>)}
        </div>
        <label className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="size-4" checked={onlyFree} onChange={(event) => setOnlyFree(event.target.checked)} />Show available names only</label>
      </fieldset>

      {history.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-sm"><span className="text-slate-600">Recent searches</span>
        {history.map((item) => <button key={item} type="button" className="min-h-9 break-all font-semibold text-indigo-700 hover:underline" aria-label={`Search ${item} again`} onClick={() => repeat(item)}>{item}</button>)}
        <button type="button" className="min-h-9 text-slate-600 underline" onClick={() => clearHistory(account)}>Clear</button></div>}
    </section>

    <div aria-live="polite" aria-busy={status?.state === "checking"} className="space-y-6">
      {asked && !known && <Notice>Vizo does not check .{asked} names. Here are the endings we check.</Notice>}
      {label && (!status || status.state === "checking") && <p role="status" className="text-sm text-slate-600">Checking {label} with every ending…</p>}
      {status?.state === "failed" && <Notice tone="danger">{status.message} <button type="button" className="font-semibold underline" onClick={() => void check(label)}>Try again</button></Notice>}
      {status?.state === "done" && main && <>
        <MainResult line={main} rule={rule(main.name)} />
        {ideas.length > 0 && main.state === "taken" && <Ideas ideas={ideas} rule={rule} />}
        <section aria-label="Other endings" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-5 py-4 text-lg font-semibold text-slate-900">Other endings</h2>
          {rows.length ? <ul className="divide-y divide-slate-100">{rows.map((item) => <Result key={item.name} line={item} rule={rule(item.name)} />)}</ul>
            : <p className="px-5 py-6 text-sm text-slate-600">{onlyFree ? "No other available names. Show all names or try another word." : "Choose more endings above to see more names."}</p>}
        </section>
        {ideas.length > 0 && main.state !== "taken" && <Ideas ideas={ideas} rule={rule} />}
        <p className="text-xs text-slate-600">{status.confirmed ? "Availability was checked with the domain registrar." : registrar ? "The domain registrar did not answer, so no name can be confirmed as available. Please search again in a minute." : "Availability was checked with the public domain registries. The registrar confirms it again before you pay."}{" "}
          Prices are for one year in Rwandan francs, tax included.{sold?.length ? "" : " The list of endings that Vizo sells could not be loaded."}</p>
      </>}
      {!label && !error && <Beginner />}
    </div>
  </div>;
}

function Ideas({ ideas, rule }: { ideas: Line[]; rule: (name: string) => Extension | undefined }) {
  return <section aria-label="Similar names" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <h2 className="border-b border-slate-100 px-5 py-4 text-lg font-semibold text-slate-900">Similar names that are free</h2>
    <ul className="divide-y divide-slate-100">{ideas.map((item) => <Result key={item.name} line={item} rule={rule(item.name)} />)}</ul>
  </section>;
}

/** Shown before the first search, for people who never bought a domain. */
function Beginner() {
  const tips: [string, string][] = [
    ["1. Choose a name", "Short names are easier to remember. Your business name is a good start."],
    ["2. Choose an ending", ".com is known everywhere. Other endings can fit your work or country."],
    ["3. Keep it every year", "You pay for one year at a time. The renewal price is shown next to the first price."],
  ];
  return <Panel title="New to domains?" description="A domain is your address on the internet, for example yourbusiness.com. You can use it for a website and for email.">
    <ul className="grid gap-4 md:grid-cols-3">{tips.map(([title, body]) => <li key={title} className="rounded-xl bg-slate-50 p-4"><h3 className="text-sm font-semibold text-slate-900">{title}</h3><p className="mt-1 text-sm text-slate-600">{body}</p></li>)}</ul>
  </Panel>;
}
