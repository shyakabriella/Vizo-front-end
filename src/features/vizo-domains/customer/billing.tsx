"use client";

import { useState } from "react";
import { z } from "zod";

import { CloudInvoices } from "@/features/cloud/invoices";

import { formatDate, formatMoney, humanize } from "../shared/format";
import { billingRow } from "../shared/schemas";
import { Badge, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";

const allKinds = [["invoices", "Invoices"], ["transactions", "Payments"], ["receipts", "Receipts"]];
type Row = z.infer<typeof billingRow>;

export function BillingTable({ admin = false, only }: { admin?: boolean; only?: string[] }) {
  const kinds = only ? allKinds.filter(([value]) => only.includes(value)) : allKinds;
  const [kind, setKind] = useState(kinds[0][0]);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Row | null>(null);
  const query = useDomainQuery(admin ? "get_api_admin_domains_billing_kind" : "get_api_my_domains_billing_kind", z.array(billingRow), { path: { kind }, query: { page } });
  const base = admin ? "/admin/domains/orders/" : "/dashboard/domains/orders/";
  return <Panel title={kinds.length === 1 ? kinds[0][1] : "Billing records"}>
    {kinds.length > 1 && <div role="group" aria-label="Billing record type" className="flex flex-wrap gap-2">{kinds.map(([value, label]) => <button key={value} type="button" aria-pressed={kind === value} className={kind === value ? styles.primary : styles.secondary} onClick={() => { setKind(value); setPage(1); setOpen(null); }}>{label}</button>)}</div>}
    <QueryState query={query} empty="No records.">
      <RowList caption={`Domain ${kind}`} rows={query.data ?? []} rowKey={(row) => row.invoice_number} columns={[
        { label: "Domain", cell: (row) => <TextLink href={`${base}${row.order_id}`}>{row.name}</TextLink> }, { label: "For", cell: (row) => humanize(row.purpose) },
        { label: kind === "receipts" ? "Receipt" : "Invoice", cell: (row) => <span className="break-all">{kind === "receipts" ? row.receipt_number : row.invoice_number}</span> },
        { label: "Total", cell: (row) => formatMoney(row.total, row.currency) }, { label: "Due", cell: (row) => formatMoney(row.amount_due, row.currency) },
        { label: "Status", cell: (row) => <Badge value={kind === "invoices" ? row.status : row.transaction_status} /> }, { label: "Date", cell: (row) => formatDate(kind === "invoices" ? row.issued_at : row.paid_at ?? row.issued_at) },
        { label: "Document", cell: (row) => <button type="button" className="font-semibold text-indigo-700 underline" aria-label={`View ${row.name} ${kind.slice(0, -1)}`} onClick={() => setOpen(row)}>View</button> },
      ]} />
      <Pager pagination={query.pagination} disabled={query.loading} onPage={setPage} />
    </QueryState>
    {open && <article aria-label={open.paid_at ? "Receipt" : "Invoice"} className="space-y-4 rounded-xl border border-slate-300 p-5 text-sm">
      <div className="flex flex-wrap justify-between gap-3"><h3 className="text-lg font-semibold">{open.paid_at ? "Vizo Domains receipt" : "Vizo Domains invoice"}</h3><Badge value={open.status} /></div>
      <p className="break-all">{open.paid_at ? open.receipt_number : open.invoice_number}<br />Issued {formatDate(open.issued_at)}{open.paid_at && <>, paid {formatDate(open.paid_at, true)}</>}{open.refunded_at && <>, refunded {formatDate(open.refunded_at, true)}</>}</p>
      <ul>{open.line_items.map((item) => <li key={item.domain} className="flex justify-between gap-3"><span className="break-all">{item.domain}, {item.years} year</span><span>{formatMoney(item.amount, open.currency)}</span></li>)}</ul>
      <dl className="space-y-1 border-t border-slate-200 pt-3">{([["Subtotal with fees", open.subtotal], ["Discount", -open.discount_amount], ["Taxes", open.tax_amount], ["Total", open.total], ["Paid", open.amount_paid]] as [string, number][]).map(([label, amount]) => <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd>{formatMoney(amount, open.currency)}</dd></div>)}</dl>
      <div className="flex gap-2 print:hidden"><button type="button" className={styles.secondary} onClick={() => window.print()}>Print</button><button type="button" className={styles.secondary} onClick={() => setOpen(null)}>Close</button></div>
    </article>}
  </Panel>;
}

export function DomainBilling() {
  return <div className="space-y-6"><PageHeader title="Invoices" description="Invoices for domain registrations and renewals. To pay one, open its order." /><BillingTable only={["invoices"]} /><CloudInvoices /></div>;
}

export function DomainPayments() {
  return <div className="space-y-6"><PageHeader title="Payments" description="Payments and receipts for your domains. To request a refund, open the order." /><BillingTable only={["transactions", "receipts"]} /><CloudInvoices /></div>;
}
