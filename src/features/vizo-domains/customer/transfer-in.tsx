"use client";

import { useState } from "react";

import { errorCode } from "../shared/outcome";
import { quoteSchema, type Quote } from "../shared/schemas";
import { Feedback, Field, Notice, Panel, styles } from "../shared/ui";
import { useDomainAction, useNow } from "../shared/use-domain";
import { DomainCheckout } from "./domain-checkout";
import { Countdown, PriceBreakdown, quoteIsUsable } from "./domain-quotation";

const pattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,24}$/;

export function TransferIn() {
  const now = useNow();
  const action = useDomainAction();
  const [text, setText] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [checkout, setCheckout] = useState(false);
  const name = text.trim().toLowerCase();

  if (quote && checkout) return <DomainCheckout key={quote.id} transfer quote={quote} extension={null} onBack={() => setCheckout(false)} />;

  function ask(event: React.FormEvent) {
    event.preventDefault();
    if (!pattern.test(name)) return;
    setQuote(null);
    void action.run("post_api_domains_transfers_quote", quoteSchema, { body: { name } }, {
      onSuccess: setQuote,
      onError: (cause) => {
        if (errorCode(cause) === "not_quotable") action.setError("This domain cannot be moved now. It may not be registered yet, or it is a premium name.");
        if (["extension_disabled", "unsupported_extension", "no_rate"].includes(errorCode(cause) ?? "")) action.setError("Vizo cannot take over domains with this ending yet.");
      },
    });
  }

  return <Panel title="Transfer a domain to Vizo" description="Keep your domain name and manage it here. You do not need a business account.">
    <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700"><li>At your current registrar, unlock the domain and ask for its transfer code.</li><li>Get the price here, enter the code and pay.</li><li>Approve the email from your current registrar if one arrives. The move takes five to seven days.</li></ol>
    <Feedback error={action.error} />
    <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={ask}>
      <div className="sm:flex-1"><Field label="Domain name">{(id) => <input id={id} maxLength={80} autoCapitalize="none" spellCheck={false} placeholder="example.com" className={styles.input} value={text} onChange={(event) => { setText(event.target.value); setQuote(null); }} />}</Field></div>
      <button type="submit" className={styles.primary} disabled={action.busy || !pattern.test(name)}>{action.busy ? "Checking…" : "Get transfer price"}</button></form>
    {quote && <div className="space-y-4 rounded-xl bg-slate-50 p-4"><p className="break-all font-semibold">{quote.name}</p><PriceBreakdown price={quote.price} label="Transfer to Vizo" />
      {quoteIsUsable(quote, quote.name, now) ? <><p className="text-sm text-slate-600">This price is valid for <Countdown expires={quote.expires} now={now} />. For most endings it includes one more year.</p>
        <button type="button" className={styles.primary} onClick={() => setCheckout(true)}>Continue</button></> : <Notice tone="warning">This price has expired. Ask for a new one.</Notice>}</div>}
  </Panel>;
}
