"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";

import { domainRequest } from "../api";
import { domainErrorMessage } from "../errors";
import { formatMoney } from "../shared/format";
import { errorCode, errorStatus } from "../shared/outcome";
import { catalogSchema } from "../shared/schemas";
import { Badge, Notice, styles } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { ExtensionCatalog } from "./extension-catalog";
import { byPopularity, normalizeSearch, searchLimit } from "./search";

const offerSchema = z.object({ available: z.boolean(), tier: z.string().nullable(), price: z.object({ registration_rwf: z.number(), renewal_rwf: z.number().nullable() }).nullable() });
const searchSchema = z.object({ reserved: z.boolean(), results: z.record(z.string(), offerSchema) });
type Result = { name: string; data: z.infer<typeof searchSchema> };

function searchError(cause: unknown): string {
  switch (errorCode(cause)) {
    case "invalid_name": return "This name cannot be registered. Use letters, numbers and hyphens, and avoid names reserved by Vizo.";
    case "unsupported_extension": return "Vizo does not offer this extension. Choose one from the list below.";
    case "no_extensions": return "No domain extensions are available right now.";
    case "provider_busy": return "Many people are searching right now. Wait a minute, then search again.";
  }
  if (errorStatus(cause) === 429) return "You have searched several times in a minute. Wait a moment, then search again.";
  if (errorStatus(cause) === 503) return "The domain registry service is unavailable. No availability result could be confirmed.";
  return domainErrorMessage(cause);
}

const sellable = (data: Result["data"], name: string) => {
  const item = data.results[name];
  return Boolean(item?.available && item.tier === "standard" && !data.reserved);
};

/** Search used by the public marketplace and the customer dashboard. `onSelect(null)` means the selection no longer applies. */
export function DomainSearch({ initial = null, onSelect, actionLabel, compact = false, buttonClass = styles.primary, children }: { initial?: string | null; onSelect: (name: string | null, open: boolean) => void; actionLabel: string; compact?: boolean; buttonClass?: string; children?: ReactNode }) {
  const [query, setQuery] = useState(initial ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const select = useRef(onSelect);
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema);

  useEffect(() => {
    select.current = onSelect;
  });

  const run = useCallback(async (name: string, choose: boolean) => {
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    try {
      const response = await domainRequest("get_api_domains_search", searchSchema, { query: { q: name }, signal: controller.signal });
      if (controller.signal.aborted) return;
      setResult({ name, data: response.data });
      if (choose && sellable(response.data, name)) select.current(name, false);
    } catch (cause) {
      if (!controller.signal.aborted) setError(searchError(cause));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    // A name chosen before signing in is checked again; the earlier public result is never trusted.
    const timer = initial ? window.setTimeout(() => void run(initial, true), 0) : undefined;
    return () => {
      window.clearTimeout(timer);
      active.current?.abort();
    };
  }, [initial, run]);

  function edit(value: string) {
    // Results always belong to the text in the box. Editing cancels the request and clears them.
    active.current?.abort();
    active.current = null;
    setQuery(value);
    setLoading(false);
    setResult(null);
    setError("");
    onSelect(null, false);
  }

  function chooseExtension(extension: string) {
    const label = normalizeSearch(query)?.split(".")[0];
    edit(label ? `${label}.${extension}` : `.${extension}`);
    input.current?.focus();
    if (!label) window.requestAnimationFrame(() => input.current?.setSelectionRange(0, 0));
  }

  function search(event: React.FormEvent) {
    event.preventDefault();
    if (active.current) return;
    setResult(null);
    setError("");
    onSelect(null, false);
    const name = normalizeSearch(query);
    if (!name) setError("Enter a name such as yourname or yourname.com, without https:// or www.");
    else void run(name, false);
  }

  const extensionOf = (name: string) => catalog.data?.extensions.find((item) => item.extension === name.split(".").pop());
  const entries = result ? Object.entries(result.data.results).sort((a, b) => Number(b[1].available) - Number(a[1].available)) : [];

  return <div className="space-y-8 text-slate-900">
    <section aria-label="Domain search" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-10">
      <form onSubmit={search} className="mx-auto max-w-3xl space-y-3">
        <label htmlFor="domain-search" className="block text-sm font-medium text-slate-800">Domain name</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="domain-search" ref={input} value={query} onChange={(event) => edit(event.target.value)} placeholder="yourname.com"
            maxLength={searchLimit} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="domain-search-help" required className={`${styles.input} flex-1 text-base`} />
          <button type="submit" disabled={loading} className={buttonClass}>{loading ? "Searching…" : "Search"}</button>
        </div>
        <p id="domain-search-help" className="text-xs text-slate-600">Leave out the extension to check every extension Vizo offers. Search does not reserve a name.</p>
        {error && <Notice tone="danger">{error}</Notice>}
      </form>
    </section>

    <section aria-label="Search results" aria-live="polite" aria-busy={loading} className="space-y-3">
      {loading && <p role="status" className="text-sm text-slate-600">Checking availability…</p>}
      {result && <>
        <h2 className="break-all text-xl font-semibold">Results for {result.name}</h2>
        {entries.length === 0 && <Notice>No matching domains were returned. Try another name.</Notice>}
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {entries.map(([name, item]) => {
            const extension = extensionOf(name);
            const premium = item.available && item.tier !== "standard";
            const offered = sellable(result.data, name);
            return <li key={name} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <h3 className="break-all font-semibold text-slate-900">{name}</h3>
                <p className="mt-1 text-xs text-slate-600">
                  {premium ? "Premium names are not sold through Vizo." : !item.available ? "Already registered or restricted." : item.price ? <><strong className="text-sm text-slate-900">{formatMoney(item.price.registration_rwf)}</strong> for the first year, tax included.{item.price.renewal_rwf !== null && ` Renewal currently ${formatMoney(item.price.renewal_rwf)} a year.`}</> : "Price not available right now."}
                  {offered && extension?.company_required && " Company name required."}
                  {offered && extension && extension.countries.length > 0 && ` Only for owners in ${extension.countries.join(", ")}.`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge label={offered ? "Available" : premium ? "Premium" : "Unavailable"} tone={offered ? "success" : "neutral"} />
                {offered && item.price && <button type="button" className={styles.secondary} aria-label={`${actionLabel} ${name}`} onClick={() => onSelect(name, extension?.checkout ?? false)}>{actionLabel.replace(/ for$/, "")}</button>}
              </div>
            </li>;
          })}
        </ul>
        {entries.some(([, item]) => item.price) && <p className="text-xs text-slate-600">These are estimated prices. The final price is confirmed in your quotation at checkout, and availability can change until the domain is registered.</p>}
      </>}
    </section>

    {children}
    {!compact ? <ExtensionCatalog query={catalog} onSelect={chooseExtension} />
      : catalog.data && <div className="space-y-3 text-center">
        <h3 className="text-sm font-semibold text-slate-800">Extensions you can search</h3>
        <ul className="flex flex-wrap justify-center gap-2">{catalog.data.extensions.filter((item) => item.enabled).sort(byPopularity).map((item) => <li key={item.extension}>
          <button type="button" aria-label={`Use .${item.extension}`} onClick={() => chooseExtension(item.extension)} className="min-h-11 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:border-teal-600 hover:text-teal-700">.{item.extension}</button>
        </li>)}</ul>
      </div>}
  </div>;
}
