"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate, formatMoney, humanize } from "../shared/format";
import { catalogSchema } from "../shared/schemas";
import { Badge, Confirm, Facts, Feedback, Field, Notice, Pager, Panel, QueryState, RowList, styles, Table } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";

const nullable = z.string().nullable();
const kinds = ["registration", "renewal", "transfer"] as const;
type Kind = (typeof kinds)[number];
const split = { rwf: z.number(), tax_rwf: z.number(), cost_rwf: z.number(), conversion_rwf: z.number(), payment_rwf: z.number(), margin_rwf: z.number(), margin_percent: z.number() };
const line = z.object({ cost_usd: z.string(), suggested_rwf: z.number(), ...split }).nullable();
const markup = z.object({ bp: z.number(), fixed: z.number() });
const priceRow = z.object({
  id: z.number(), extension: z.string(), registrar: z.string(), state: z.enum(["proposed", "rejected", "withdrawn", "in_effect", "scheduled", "replaced"]), fx: z.string(), cost_source: z.enum(["registrar", "manual"]), costs_at: z.string(),
  rules: z.object({ tax_bp: z.number(), payment_bp: z.number(), payment_fixed: z.number(), conversion_bp: z.number(), min_margin_bp: z.number(), round_to: z.number(), markups: z.object({ registration: markup, renewal: markup, transfer: markup }) }),
  prices: z.object({ registration: line, renewal: line, transfer: line }), promotion: z.object({ starts: z.string(), ends: z.string(), ...split }).nullable(),
  effective_at: nullable, proposed_by: z.number(), decided_by: z.number().nullable(), decided_at: nullable, created_at: z.string(),
});
type PriceRow = z.infer<typeof priceRow>;
const eventRow = z.object({ id: z.number(), price_id: z.number().nullable(), extension: z.string(), event: z.string(), actor: z.number().nullable(), detail: z.record(z.string(), z.unknown()).nullable(), created_at: z.string() });

const states: Record<PriceRow["state"], [string, "success" | "warning" | "info" | "neutral"]> = { in_effect: ["In effect", "success"], proposed: ["Waiting for approval", "warning"], scheduled: ["Approved, starts later", "info"], replaced: ["Replaced", "neutral"], rejected: ["Rejected", "neutral"], withdrawn: ["Withdrawn", "neutral"] };
const titles: Record<Kind, string> = { registration: "Registration, first year", renewal: "Renewal, each year", transfer: "Transfer to Vizo" };
const percent = /^(?:\d{1,3}(?:\.\d{1,2})?)$/;
const amount = /^\d{1,9}$/;
const usd = /^\d{1,5}(?:\.\d{1,2})?$/;
const rate = /^\d{1,6}(?:\.\d{1,6})?$/;
const points = (value: string) => Math.round(Number(value) * 100);
const iso = (value: string) => new Date(value).toISOString();
const each = <T,>(make: (kind: Kind) => T) => Object.fromEntries(kinds.map((kind) => [kind, make(kind)])) as Record<Kind, T>;
const empty = { extension: "com", fx: "", tax: "18", payment: "3", paymentFixed: "0", conversion: "2", minimum: "5", round: "100", markup: each(() => "20"), fixed: each(() => "0"), own: each(() => ""), cost: each(() => ""), byHand: false, promo: "", promoStarts: "", promoEnds: "" };

function Proposal({ onSaved }: { onSaved: () => void }) {
  const [form, setForm] = useState(empty);
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema);
  const action = useDomainAction();
  const set = (change: Partial<typeof empty>) => setForm({ ...form, ...change });
  const promoted = Boolean(form.promo || form.promoStarts || form.promoEnds);
  const valid = (!form.fx || rate.test(form.fx)) && [form.tax, form.payment, form.conversion, form.minimum, ...Object.values(form.markup)].every((value) => percent.test(value)) && [form.paymentFixed, ...Object.values(form.fixed)].every((value) => amount.test(value))
    && Object.values(form.own).every((value) => !value || (amount.test(value) && Number(value) > 0)) && (!form.byHand || (usd.test(form.cost.registration) && usd.test(form.cost.renewal) && (!form.cost.transfer || usd.test(form.cost.transfer))))
    && (!promoted || (amount.test(form.promo) && Boolean(form.promoStarts) && Boolean(form.promoEnds)));
  const text = (label: string, value: string, change: (value: string) => void, hint?: string, type = "text") => <Field label={label} hint={hint}>{(id, describedBy) => <input id={id} aria-describedby={describedBy} type={type} inputMode={type === "text" ? "decimal" : undefined} className={styles.input} value={value} onChange={(event) => change(type === "text" ? event.target.value.trim() : event.target.value)} />}</Field>;
  const own = Object.fromEntries(kinds.filter((kind) => form.own[kind]).map((kind) => [kind, Number(form.own[kind])]));
  const send = () => void action.run("post_api_admin_domains_prices", priceRow, { body: {
    extension: form.extension, ...(form.fx ? { fx: form.fx } : {}), tax_bp: points(form.tax), payment_bp: points(form.payment), payment_fixed: Number(form.paymentFixed), conversion_bp: points(form.conversion), min_margin_bp: points(form.minimum), round_to: Number(form.round),
    markups: each((kind) => ({ bp: points(form.markup[kind]), fixed: Number(form.fixed[kind]) })), ...(Object.keys(own).length ? { prices: own } : {}),
    ...(form.byHand ? { costs: { registration: form.cost.registration, renewal: form.cost.renewal, transfer: form.cost.transfer || null } } : {}),
    ...(promoted ? { promotion: { rwf: Number(form.promo), starts: iso(form.promoStarts), ends: iso(form.promoEnds) } } : {}),
  } }, { success: "Proposal saved. Customers do not see it until it is approved below.", onSuccess: () => { set({ own: each(() => ""), promo: "", promoStarts: "", promoEnds: "" }); onSaved(); } });

  return <Panel title="Calculate a price" description="Vizo reads the registrar cost and calculates a proposal. Nothing changes for customers until you approve it."><Feedback error={action.error} notice={action.notice} />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Extension to price">{(id) => <select id={id} className={styles.input} value={form.extension} onChange={(event) => set({ extension: event.target.value })}>{catalog.data?.extensions.filter((item) => item.reason !== "extension_blocked").map((item) => <option key={item.extension} value={item.extension}>.{item.extension}{item.enabled ? "" : " (not offered)"}</option>)}</select>}</Field>
      {text("RWF for 1 USD", form.fx, (fx) => set({ fx }), "Leave empty for the latest recorded rate.")}
      {text("Tax on the sale (%)", form.tax, (tax) => set({ tax }))}
      {text("Payment company (%)", form.payment, (payment) => set({ payment }), "Part of the whole amount paid.")}
      {text("Payment company, fixed (RWF)", form.paymentFixed, (paymentFixed) => set({ paymentFixed }))}
      {text("Cost of buying USD (%)", form.conversion, (conversion) => set({ conversion }))}
      {text("Minimum margin (%)", form.minimum, (minimum) => set({ minimum }), "Below this, Vizo stops selling and warns you.")}
      <Field label="Round up to">{(id) => <select id={id} className={styles.input} value={form.round} onChange={(event) => set({ round: event.target.value })}>{["1", "10", "50", "100", "500", "1000"].map((value) => <option key={value} value={value}>{value} RWF</option>)}</select>}</Field>
    </div>
    {kinds.map((kind) => <fieldset key={kind} className="rounded-xl border border-slate-200 p-4"><legend className="px-1 text-sm font-semibold">{titles[kind]}</legend><div className="grid gap-4 sm:grid-cols-3">
      {text(`Markup for ${kind} (%)`, form.markup[kind], (value) => set({ markup: { ...form.markup, [kind]: value } }))}
      {text(`Fixed markup for ${kind} (RWF)`, form.fixed[kind], (value) => set({ fixed: { ...form.fixed, [kind]: value } }))}
      {text(`Own ${kind} price (RWF)`, form.own[kind], (value) => set({ own: { ...form.own, [kind]: value } }), "Optional. Tax included. Replaces the calculated price.")}</div></fieldset>)}
    <details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Promotion for the first year</summary><div className="mt-4 grid gap-4 sm:grid-cols-3">
      {text("Promotion price (RWF)", form.promo, (promo) => set({ promo }))}{text("Promotion starts", form.promoStarts, (promoStarts) => set({ promoStarts }), undefined, "datetime-local")}{text("Promotion ends", form.promoEnds, (promoEnds) => set({ promoEnds }), undefined, "datetime-local")}</div></details>
    <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.byHand} onChange={(event) => set({ byHand: event.target.checked })} />Enter the registrar costs by hand</label>
    {form.byHand && <div className="grid gap-4 sm:grid-cols-3">{kinds.map((kind) => <div key={kind}>{text(`Registrar cost for ${kind} (USD)`, form.cost[kind], (value) => set({ cost: { ...form.cost, [kind]: value } }), kind === "transfer" ? "Leave empty when transfers are not possible." : undefined)}</div>)}</div>}
    <button type="button" className={styles.primary} disabled={!valid || action.busy} onClick={send}>{action.busy ? "Calculating…" : "Calculate and save proposal"}</button>
  </Panel>;
}

function Price({ item, reload }: { item: PriceRow; reload: () => void }) {
  const [starts, setStarts] = useState("");
  const action = useDomainAction();
  const [label, tone] = states[item.state];
  const waiting = item.state === "proposed";
  const rows = [...kinds.flatMap((kind) => { const value = item.prices[kind]; return value ? [{ name: titles[kind], suggested: value.suggested_rwf as number | null, cost: value.cost_usd as string | null, value }] : []; }), ...(item.promotion ? [{ name: "Promotion, first year", suggested: null, cost: null, value: item.promotion }] : [])];
  const decide = (decision: "approve" | "reject" | "withdraw", success: string) => void action.run("post_api_admin_domains_prices_price_decision", priceRow, { path: { price: item.id }, body: { decision, ...(decision === "approve" && starts ? { effective_at: iso(starts) } : {}) } }, { success, onSuccess: reload });
  return <details open={waiting} className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer"><span className="mr-3 font-semibold">.{item.extension}</span><Badge label={label} tone={tone} /> <span className="text-sm text-slate-600">{item.prices.registration && `${formatMoney(item.prices.registration.rwf)} first year`}{item.prices.renewal && `, ${formatMoney(item.prices.renewal.rwf)} renewal`}</span></summary>
    <div className="mt-4 space-y-4"><Feedback error={action.error} notice={action.notice} />
      <Table caption={`Price ${item.id} for .${item.extension}`} rows={rows} rowKey={(row) => row.name} columns={[
        { label: "Price for", cell: (row) => row.name }, { label: "Customer pays", cell: (row) => <strong>{formatMoney(row.value.rwf)}</strong> }, { label: "Gross margin", cell: (row) => <span className={row.value.margin_rwf < 0 ? "font-semibold text-red-700" : undefined}>{formatMoney(row.value.margin_rwf)} ({row.value.margin_percent}%)</span> },
        { label: "Registrar cost", cell: (row) => <>{formatMoney(row.value.cost_rwf)}{row.cost && <span className="block text-xs text-slate-600">{row.cost} USD</span>}</> }, { label: "Buying USD", cell: (row) => formatMoney(row.value.conversion_rwf) }, { label: "Payment company", cell: (row) => formatMoney(row.value.payment_rwf) }, { label: "Tax", cell: (row) => formatMoney(row.value.tax_rwf) },
        { label: "Calculated", cell: (row) => row.suggested === null ? "None" : formatMoney(row.suggested) }]} />
      <Facts items={[["Exchange rate", `1 USD = ${item.fx} RWF`], ["Costs", `${item.cost_source === "manual" ? "Entered by hand" : `Read from ${humanize(item.registrar)}`}, ${formatDate(item.costs_at, true)}`], ["Minimum margin", `${item.rules.min_margin_bp / 100}%`], ["Proposed", `User ${item.proposed_by}, ${formatDate(item.created_at, true)}`], ["Decided", item.decided_by ? `User ${item.decided_by}, ${formatDate(item.decided_at, true)}` : "Not yet"], ["Starts", item.effective_at ? formatDate(item.effective_at, true) : "After approval"], ...(item.promotion ? [["Promotion", `${formatDate(item.promotion.starts, true)} to ${formatDate(item.promotion.ends, true)}`] as [string, string]] : [])]} />
      {waiting && <><div className="max-w-xs"><Field label="Start selling at this price" hint="Leave empty to start now.">{(id, hint) => <input id={id} aria-describedby={hint} type="datetime-local" className={styles.input} value={starts} onChange={(event) => setStarts(event.target.value)} />}</Field></div>
        <div className="flex flex-wrap gap-2"><Confirm tone="primary" label="Approve price" confirmLabel="Approve" disabled={action.busy} message={`Approve these .${item.extension} prices? Customers see them ${starts ? "from the start date" : "within a minute"}.`} onConfirm={() => decide("approve", "Price approved.")} />
          <Confirm label="Reject" confirmLabel="Reject proposal" disabled={action.busy} message="Reject this proposal? It stays in the history." onConfirm={() => decide("reject", "Proposal rejected.")} /></div></>}
      {["in_effect", "scheduled", "replaced"].includes(item.state) && <Confirm label="Withdraw price" confirmLabel="Withdraw" phrase={`.${item.extension}`} disabled={action.busy} message="Withdraw this price? Open quotations with it stop at once, and paid orders that still wait are held for the customer. If an older approved price exists, it is used again." onConfirm={() => decide("withdraw", "Price withdrawn.")} />}
    </div></details>;
}

function History({ version }: { version: number }) {
  const [page, setPage] = useState(1);
  const query = useDomainQuery("get_api_admin_domains_prices_events", z.array(eventRow), { query: { page } });
  const [seen, setSeen] = useState(version);
  if (seen !== version) { setSeen(version); query.reload(); }
  const number = (value: unknown) => typeof value === "number" ? formatMoney(value) : null;
  return <Panel title="Price and extension history" description="Every proposal, decision and extension change. It cannot be edited."><QueryState query={query} empty="No price changes yet.">
    <RowList caption="Price history" rows={query.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Extension", cell: (row) => `.${row.extension}` }, { label: "Event", cell: (row) => humanize(row.event) }, { label: "Prices", cell: (row) => [number(row.detail?.registration_rwf), number(row.detail?.renewal_rwf), number(row.detail?.transfer_rwf)].filter(Boolean).join(" / ") || "None" }, { label: "By", cell: (row) => row.actor ? `User ${row.actor}${row.event === "approved" && row.detail?.own_proposal === true ? " (own proposal)" : ""}` : "Vizo" }, { label: "Time", cell: (row) => formatDate(row.created_at, true) }]} />
    <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} /></QueryState></Panel>;
}

/** Selling prices: calculated by Vizo, decided by an administrator. */
export function ApprovedPrices() {
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const query = useDomainQuery("get_api_admin_domains_prices", z.array(priceRow), { query: { page } });
  const changed = () => { setVersion((value) => value + 1); query.reload(); };
  return <><Proposal onSaved={changed} />
    <Panel title="Selling prices" description="Customers pay exactly the approved price. When a registrar cost rises too much, the sale stops until you approve a new price."><QueryState query={query} empty="No prices yet. Nothing can be sold until a price is approved.">
      {query.data?.some((item) => item.state === "proposed") && <Notice tone="warning">A proposal is waiting for your decision.</Notice>}
      <div className="space-y-3">{query.data?.map((item) => <Price key={`${item.id}-${item.state}`} item={item} reload={changed} />)}</div>
      <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} /></QueryState></Panel>
    <History version={version} /></>;
}
