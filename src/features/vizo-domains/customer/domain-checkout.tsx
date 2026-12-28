"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { domainRequest } from "../api";
import { domainErrorMessage } from "../errors";
import { countryName, countryOptions } from "../shared/countries";
import { parseTime } from "../shared/format";
import { errorCode, mutationOutcome } from "../shared/outcome";
import { removeFromCart } from "@/lib/domain-cart";
import { addMarker, removeMarker } from "../shared/recovery";
import { capabilitySchema, catalogSchema, createdOrder, recoverySchema, termsSchema, type Extension, type Quote } from "../shared/schemas";
import { Facts, Notice, Panel, QueryState, styles, TextLink } from "../shared/ui";
import { useDomainQuery, useNow } from "../shared/use-domain";
import { DestinationChoice, type Destination } from "./business-choice";
import { contactPayload, contactSchema, emptyContact, type Contact, type ContactInput } from "./contact";
import { Countdown, PriceBreakdown, quoteIsUsable } from "./domain-quotation";

const fields: { key: keyof ContactInput; label: string; type?: string; complete: string; max: number; hint?: string }[] = [
  { key: "first", label: "First name", complete: "given-name", max: 120 },
  { key: "last", label: "Last name", complete: "family-name", max: 120 },
  { key: "email", label: "Email address", type: "email", complete: "email", max: 254, hint: "The registrar may send ownership notices here." },
  { key: "company", label: "Organisation", complete: "organization", max: 120 },
  { key: "calling", label: "Country calling code", type: "tel", complete: "tel-country-code", max: 4, hint: "For example 250 for Rwanda." },
  { key: "phone", label: "Phone number", type: "tel", complete: "tel-national", max: 20, hint: "For example 788 123 456." },
  { key: "state", label: "Province or state", complete: "address-level1", max: 120 },
  { key: "city", label: "City", complete: "address-level2", max: 120 },
  { key: "postal", label: "Postal code", complete: "postal-code", max: 120 },
  { key: "address", label: "Street address", complete: "street-address", max: 120 },
];

const codePattern = /^[\x21-\x7E]{4,255}$/;

function rejection(cause: unknown): string {
  switch (errorCode(cause)) {
    case "already_claimed": return "An order for this name is already open. Check your orders before requesting a new quotation.";
    case "expired_quote": return "The quotation expired before the order was created. Go back and request a new one.";
    case "terms_changed": return "The registration terms changed. Go back and request a new quotation.";
    case "country_not_eligible": return "This extension is not available to owners in the selected country.";
    case "company_required": return "This extension requires a company name.";
    case "extension_disabled": return "Vizo no longer offers this extension.";
    case "forbidden": case "not_found": return "The selected business can no longer be used. Choose another business or register the domain only.";
    default: return domainErrorMessage(cause);
  }
}

/** Checkout of a new domain or, with `transfer`, of a domain that comes from another registrar. */
export function DomainCheckout({ quote, extension, transfer = false, onBack }: { quote: Quote; extension: Extension | null; transfer?: boolean; onBack: () => void }) {
  const router = useRouter();
  const { user } = useAuth();
  const now = useNow();
  const terms = useDomainQuery("get_api_domains_terms", termsSchema);
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema, {}, { enabled: !extension });
  const [form, setForm] = useState<ContactInput>(emptyContact);
  const [issues, setIssues] = useState<Partial<Record<keyof ContactInput, string>>>({});
  const [destination, setDestination] = useState<Destination>(null);
  const [accepted, setAccepted] = useState(false);
  const [code, setCode] = useState("");
  const [review, setReview] = useState<Contact | null>(null);
  const [phase, setPhase] = useState<"form" | "sending" | "checking" | "unknown" | "absent">("form");
  const [error, setError] = useState("");
  const pending = useRef(false);

  const rules = extension ?? catalog.data?.extensions.find((item) => item.extension === quote.name.split(".").pop()) ?? null;
  const usable = quoteIsUsable(quote, quote.name, now);
  const termsMatch = terms.data?.version === quote.terms && terms.data.digest === quote.terms_digest;
  const ready = Boolean(rules && termsMatch && capabilities.data?.checkout && usable);
  const locked = phase !== "form";

  function prepare(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!rules || !ready) return;
    const parsed = contactSchema({ countries: rules.countries, companyRequired: rules.company_required }).safeParse(form);
    const problems: typeof issues = {};
    if (!parsed.success) for (const issue of parsed.error.issues) problems[issue.path[0] as keyof ContactInput] ??= issue.message;
    setIssues(problems);
    if (!parsed.success) {
      setError("Check the highlighted owner details.");
      document.getElementById(`contact-${Object.keys(problems)[0]}`)?.focus();
      return;
    }
    if (transfer && !codePattern.test(code.trim())) {
      setError("Enter the transfer code exactly as your current registrar gave it to you.");
      document.getElementById("transfer-code")?.focus();
      return;
    }
    if (!transfer && (!destination || (destination.kind === "business" && !destination.business))) {
      setError("Choose whether this domain is standalone or connects to one of your businesses.");
      return;
    }
    if (!accepted) {
      setError("Tick the box to accept the registration terms.");
      document.getElementById("accept-terms")?.focus();
      return;
    }
    setReview(parsed.data);
  }

  const open = (order: string) => {
    if (user) removeMarker(user.id, quote.id);
    removeFromCart(quote.name);
    router.push(`/dashboard/domains/orders/${order}`);
  };

  /** Ask the server which order, if any, belongs to this exact quotation. */
  async function recover() {
    setPhase("checking");
    try {
      const { data } = await domainRequest("get_api_my_domains_quotes_quote", recoverySchema, { path: { quote: quote.id } });
      if (data.order) open(data.order.id);
      else setPhase("absent");
    } catch {
      setPhase("unknown");
    }
  }

  async function submit() {
    if (pending.current || !user || !review || !terms.data || !quoteIsUsable(quote, quote.name, Date.now())) return;
    pending.current = true;
    setError("");
    setPhase("sending");
    addMarker(user.id, { quote: quote.id, name: quote.name, expires: parseTime(quote.expires), at: Date.now() });
    try {
      const { data } = await domainRequest("post_api_domains_orders", createdOrder, { body: {
        quote: quote.id, terms: terms.data.version, terms_digest: terms.data.digest, accepted: true, contact: contactPayload(review), ...(transfer ? { auth_code: code.trim() } : {}),
        ...(destination?.kind === "business" && destination.business ? { business_id: destination.business.id } : {}),
      } });
      open(data.id);
    } catch (cause) {
      if (mutationOutcome(cause) === "rejected") {
        removeMarker(user.id, quote.id);
        setError(rejection(cause));
        setPhase("form");
        setReview(null);
      } else {
        await recover();
      }
    } finally {
      pending.current = false;
    }
  }

  const summary = <aside className="space-y-4 rounded-xl bg-slate-50 p-4">
    <p className="break-all font-semibold">{quote.name}</p><PriceBreakdown price={quote.price} label={transfer ? "Transfer to Vizo" : undefined} />
    {usable ? <p className="text-xs text-slate-600">Price valid for <Countdown expires={quote.expires} now={now} /></p>
      : <Notice tone="warning">This quotation has expired. Go back and request a new one.</Notice>}
  </aside>;

  if (review) return <Panel title="Review your order">
    {summary}
    <Facts columns="sm:grid-cols-2" items={[
      ["Domain", quote.name],
      ...(transfer ? [["Order", "Transfer to Vizo"], ["Transfer code", "Entered"]] as [string, string][] : [["Registration period", "1 year"], ["Website", destination?.kind === "business" ? `Connect to ${destination.business?.name}` : "Domain only"]] as [string, string][]),
      ["Registered owner", `${review.first} ${review.last}${review.company ? `, ${review.company}` : ""}`],
      ["Email", review.email], ["Phone", contactPayload(review).phone],
      ["Address", `${review.address}, ${review.city}, ${review.state}, ${review.postal ? `${review.postal}, ` : ""}${countryName(review.country)}`],
      ["Terms accepted", quote.terms],
    ]} />
    {phase === "form" && <Notice>Creating the order opens an invoice. No payment is taken until you choose to pay.</Notice>}
    {(phase === "sending" || phase === "checking") && <Notice>{phase === "sending" ? "Creating your order…" : "The response was interrupted. Checking whether your order was created…"}</Notice>}
    {phase === "unknown" && <Notice tone="warning">We could not confirm whether the order was created. Do not start another order. Check again when your connection is back.</Notice>}
    {phase === "absent" && <Notice tone="warning">Vizo has no order for this quotation yet. Check again, or submit the same quotation: it can only ever create one order.</Notice>}
    <div className="flex flex-wrap gap-2">
      {["unknown", "absent"].includes(phase) && <button type="button" className={styles.primary} onClick={() => void recover()}>Check order status</button>}
      {["form", "sending", "absent"].includes(phase) && <button type="button" className={phase === "absent" ? styles.secondary : styles.primary} disabled={phase === "sending" || !usable} onClick={() => void submit()}>
        {phase === "absent" ? "Submit the same quotation" : phase === "sending" ? "Creating order…" : "Create order"}</button>}
      <button type="button" className={styles.secondary} disabled={locked} onClick={() => setReview(null)}>Edit details</button>
    </div>
  </Panel>;

  return <Panel title={`${transfer ? "Transfer" : "Register"} ${quote.name}`} actions={<button type="button" className={styles.secondary} onClick={onBack}>Back to quotation</button>}>
    {summary}
    {error && <Notice tone="danger">{error} {error.includes("orders") && <TextLink href="/dashboard/domains/orders">View orders</TextLink>}</Notice>}
    {capabilities.data && !capabilities.data.checkout && <Notice tone="warning">Domain registration is not open yet. You can search and view prices, but orders cannot be created.</Notice>}
    {terms.data && !termsMatch && <Notice tone="warning">The registration terms changed after this quotation. Go back and request a new one.</Notice>}
    <QueryState query={capabilities}>{null}</QueryState>
    {!extension && <QueryState query={catalog}>{null}</QueryState>}

    <form noValidate onSubmit={prepare} className="space-y-8">
      {transfer ? <fieldset disabled={!ready} className="space-y-4 disabled:opacity-60"><legend className="text-base font-semibold">1. Transfer code</legend>
        <div className="space-y-1"><label htmlFor="transfer-code" className="block text-sm font-medium">Transfer code</label>
          <input id="transfer-code" aria-describedby="transfer-code-help" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={255} required value={code} className={styles.input} onChange={(event) => setCode(event.target.value)} />
          <p id="transfer-code-help" className="text-xs text-slate-600">Also called authorization code or EPP code. Ask your current registrar for it, and ask them to unlock the domain.</p></div>
        <Notice>Your nameservers stay as they are, so your website and email keep working. You can move the DNS to Vizo later.</Notice></fieldset>
      : <fieldset disabled={!ready} className="space-y-4 disabled:opacity-60"><legend className="text-base font-semibold">1. Use of this domain</legend>
        <DestinationChoice value={destination} onChange={setDestination} /></fieldset>}

      <fieldset disabled={!ready} className="space-y-4 disabled:opacity-60"><legend className="text-base font-semibold">2. Domain owner</legend>
        <p className="text-sm text-slate-600">Enter the legal owner&apos;s details. They go to the registrar and are stored encrypted. They are not saved in this browser.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const required = field.key === "company" ? rules?.company_required : field.key !== "postal";
            const issue = issues[field.key];
            return <div key={field.key} className="space-y-1">
              <label htmlFor={`contact-${field.key}`} className="block text-sm font-medium">{field.label}{!required && " (optional)"}</label>
              <input id={`contact-${field.key}`} name={field.key} type={field.type ?? "text"} autoComplete={field.complete} maxLength={field.max} required={required} value={form[field.key]}
                aria-invalid={Boolean(issue)} aria-describedby={issue || field.hint ? `contact-${field.key}-help` : undefined} className={`${styles.input} ${issue ? "border-red-500" : ""}`}
                onChange={(event) => { const value = event.target.value; setForm((current) => ({ ...current, [field.key]: value })); }} />
              {(issue || field.hint) && <p id={`contact-${field.key}-help`} className={`text-xs ${issue ? "text-red-700" : "text-slate-600"}`}>{issue ?? field.hint}</p>}
            </div>;
          })}
          <div className="space-y-1"><label htmlFor="contact-country" className="block text-sm font-medium">Country</label>
            <select id="contact-country" autoComplete="country" required value={form.country} aria-invalid={Boolean(issues.country)} aria-describedby="contact-country-help" className={styles.input}
              onChange={(event) => { const value = event.target.value; setForm((current) => ({ ...current, country: value })); }}>
              <option value="">Choose a country</option>{countryOptions(rules?.countries ?? []).map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
            <p id="contact-country-help" className={`text-xs ${issues.country ? "text-red-700" : "text-slate-600"}`}>{issues.country ?? (rules?.countries.length ? "Only eligible countries are listed." : "")}</p></div>
        </div></fieldset>

      <fieldset disabled={!ready} className="space-y-4 disabled:opacity-60"><legend className="text-base font-semibold">3. Registration terms</legend>
        <QueryState query={terms}><div tabIndex={0} role="region" aria-label="Registration terms" className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">{terms.data?.body}</div>
          <p className="text-xs text-slate-600">Version {terms.data?.version}</p></QueryState>
        <label className="flex items-start gap-3 text-sm"><input id="accept-terms" type="checkbox" className="mt-1" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
          <span>I accept the <a href="/domains/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-700 underline">registration terms</a> and confirm the owner details are correct.</span></label>
        <Notice>The name is not reserved until it is registered. We register it within 24 hours after payment. If we cannot register it, we send your money back.</Notice></fieldset>

      <div className="space-y-2"><button type="submit" className={`${styles.primary} w-full`} disabled={!ready}>Review order</button>
        <p className="text-xs text-slate-600">You can check everything once more before the order is created.</p></div>
    </form>
  </Panel>;
}
