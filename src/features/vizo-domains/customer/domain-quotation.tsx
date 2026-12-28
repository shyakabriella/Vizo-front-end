"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { domainRequest } from "../api";
import { domainErrorMessage } from "../errors";
import { formatMoney, parseTime } from "../shared/format";
import { errorCode } from "../shared/outcome";
import { quoteSchema, type Extension, type Quote } from "../shared/schemas";
import { Notice, Panel, styles } from "../shared/ui";
import { useNow } from "../shared/use-domain";
import { DomainCheckout } from "./domain-checkout";

export function quoteIsUsable(quote: Quote, expectedName: string, now: number): boolean {
  const expiry = parseTime(quote.expires);
  return quote.name.toLowerCase() === expectedName.toLowerCase() && quote.years === 1 && !quote.reserved && quote.price.offer.available &&
    Number.isSafeInteger(quote.price.rwf) && quote.price.rwf > 0 && Number.isFinite(expiry) && expiry > now;
}

export function PriceBreakdown({ price, label = "Registration, 1 year" }: { price: Quote["price"]; label?: string }) {
  const rows: [string, number][] = [[label, price.registration]];
  if (price.fee) rows.push(["Service fee", price.fee]);
  if (price.discount) rows.push(["Discount", -price.discount]);
  rows.push(["Taxes", price.tax]);
  return <dl className="space-y-2 text-sm">
    {rows.map(([label, amount]) => <div key={label} className="flex justify-between gap-3"><dt className="text-slate-600">{label}</dt><dd>{formatMoney(amount)}</dd></div>)}
    <div className="flex justify-between gap-3 border-t border-slate-200 pt-3 text-base font-semibold"><dt>Total</dt><dd data-testid="quote-total">{formatMoney(price.rwf)}</dd></div>
  </dl>;
}

export function Countdown({ expires, now }: { expires: string; now: number }) {
  const left = Math.max(0, Math.ceil((parseTime(expires) - now) / 1000));
  return <span role="timer" className="font-mono">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>;
}

function quoteError(cause: unknown): string {
  switch (errorCode(cause)) {
    case "not_quotable": return "This name is no longer available at a standard price. Search for another name.";
    case "no_rate": case "fx_unavailable": return "Vizo has no current price for this extension. Try again later or contact support.";
    case "extension_disabled": case "unsupported_extension": return "Vizo does not currently offer this extension.";
    default: return domainErrorMessage(cause);
  }
}

export function DomainQuotation({ name, extension, auto = false, onClose }: { name: string; extension: Extension | null; auto?: boolean; onClose: () => void }) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const now = useNow();

  const requestQuote = useCallback(async () => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError("");
    setQuote(null);
    try {
      const { data } = await domainRequest("post_api_domains_quotes", quoteSchema, { body: { name, years: 1 }, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (quoteIsUsable(data, name, Date.now())) setQuote(data);
      else setError("This quotation has expired or does not match the selected domain. Request a new one.");
    } catch (cause) {
      if (!controller.signal.aborted) setError(quoteError(cause));
    } finally {
      if (active.current === controller) active.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [name]);

  useEffect(() => {
    const timer = auto ? window.setTimeout(() => void requestQuote(), 0) : undefined;
    return () => {
      window.clearTimeout(timer);
      active.current?.abort();
      active.current = null;
    };
  }, [auto, requestQuote]);

  if (checkout && quote) return <DomainCheckout key={quote.id} quote={quote} extension={extension} onBack={() => setCheckout(false)} />;
  const usable = quote ? quoteIsUsable(quote, name, now) : false;

  return <Panel title={`Quotation for ${name}`} actions={<button type="button" className={styles.secondary} onClick={onClose}>Close</button>}>
    {error && <Notice tone="danger">{error}</Notice>}
    {quote && <>
      <PriceBreakdown price={quote.price} />
      {usable ? <p className="text-sm text-slate-600">This price is valid for <Countdown expires={quote.expires} now={now} />.</p>
        : <Notice tone="warning">This quotation has expired. Request a new one to continue.</Notice>}
      <p className="text-sm text-slate-600">Renewal is priced separately when the domain is close to expiry.</p>
    </>}
    {quote && usable ? <button type="button" className={`${styles.primary} w-full`} onClick={() => setCheckout(true)}>Continue to owner details</button>
      : <button type="button" className={styles.primary} disabled={loading} onClick={() => void requestQuote()}>{loading ? "Preparing quotation…" : quote ? "Request new quotation" : "Get official price"}</button>}
    <p className="text-xs text-slate-600">A quotation does not reserve or register a name. If we cannot register it after you paid, we send your money back.</p>
  </Panel>;
}
