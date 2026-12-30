"use client";

import { useEffect, useState } from "react";

import { Badge, Notice, Panel, RowList, styles } from "@/features/vizo-domains/shared/ui";
import { type CloudInvoice, cloudError, getCloudInvoices, rwf } from "@/services/cloud.service";
import { day } from "./status";

/** Paid server orders and renewals. Shows nothing for people without servers. */
export function CloudInvoices() {
  const [rows, setRows] = useState<CloudInvoice[]>([]);
  const [open, setOpen] = useState<CloudInvoice | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getCloudInvoices().then((data) => active && setRows(data), (reason) => active && setError(cloudError(reason)));
    return () => { active = false; };
  }, []);

  if (error) return <Notice tone="warning">Cloud server invoices could not be loaded. {error}</Notice>;
  if (rows.length === 0) return null;

  return <Panel title="Cloud server invoices and payments">
    <RowList caption="Cloud server invoices" rows={rows} rowKey={(row) => row.invoice_number} columns={[
      { label: "For", cell: (row) => row.description }, { label: "Total", cell: (row) => rwf(row.total) }, { label: "Status", cell: (row) => <Badge value={row.status} /> },
      { label: "Date", cell: (row) => day(row.issued_at) }, { label: "Document", cell: (row) => <button type="button" className="font-semibold text-indigo-700 underline" onClick={() => setOpen(row)}>View</button> },
    ]} />
    {open && <article aria-label="Receipt" className="space-y-3 rounded-xl border border-slate-300 p-5 text-sm">
      <h3 className="text-lg font-semibold">Vizo Cloud receipt</h3>
      <p className="break-all">{open.invoice_number}<br />Vizo by AsyncAfrica, Kigali, Rwanda{open.paid_at && <><br />Paid with Mobile Money on {day(open.paid_at)}</>}{open.refunded_at && <><br />Refunded on {day(open.refunded_at)}, reference {open.refund_reference}</>}</p>
      <dl className="space-y-1 border-t border-slate-200 pt-3">{([[open.description, open.subtotal], ["VAT", open.tax_amount], ["Total", open.total]] as [string, number][]).map(([label, amount]) => <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd>{rwf(amount)}</dd></div>)}</dl>
      <div className="flex gap-2 print:hidden"><button type="button" className={styles.secondary} onClick={() => window.print()}>Print</button><button type="button" className={styles.secondary} onClick={() => setOpen(null)}>Close</button></div>
    </article>}
  </Panel>;
}
