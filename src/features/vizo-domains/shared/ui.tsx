"use client";

import Link from "next/link";
import { type ReactNode, useId, useState } from "react";

import type { DomainMeta } from "../contracts";
import { humanize } from "./format";
import { toneFor, type Tone } from "./status";

export const styles = {
  primary: "inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50",
  secondary: "inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50",
  danger: "inline-flex min-h-11 items-center justify-center rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50",
  input: "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100",
};

const tones: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700",
  info: "bg-blue-50 text-blue-800",
  success: "bg-emerald-50 text-emerald-800",
  warning: "bg-amber-50 text-amber-900",
  danger: "bg-red-50 text-red-800",
};

export function Badge({ value, label, tone }: { value?: string | null; label?: string; tone?: Tone }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone ?? toneFor(value)]}`}>{label ?? humanize(value)}</span>;
}

export function PageHeader({ title, description, eyebrow = "Vizo Domains", children }: { title: string; description?: string; eyebrow?: string; children?: ReactNode }) {
  return <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <p className="text-sm font-medium text-indigo-600">{eyebrow}</p>
      <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm text-slate-600">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </header>;
}

export function Panel({ title, description, actions, children }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode }) {
  const id = useId();
  return <section aria-labelledby={title ? id : undefined} className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    {title && <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id={id} className="text-lg font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}</div>
      {actions}
    </div>}
    {children}
  </section>;
}

export function Notice({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  return <div role={tone === "danger" ? "alert" : "status"} className={`rounded-xl p-4 text-sm ${tones[tone]}`}>{children}</div>;
}

export function Feedback({ error, notice }: { error?: string; notice?: string }) {
  return <>{error && <Notice tone="danger">{error}</Notice>}{notice && !error && <Notice tone="success">{notice}</Notice>}</>;
}

type QueryView = { data: unknown; error: string; loading: boolean; reload: () => void };

/** Loading, error and empty states for one query. Stale data stays visible under a refresh error. */
export function QueryState({ query, empty, children }: { query: QueryView; empty?: ReactNode; children: ReactNode }) {
  const none = Array.isArray(query.data) && query.data.length === 0;
  return <div aria-busy={query.loading} className="space-y-4">
    {query.error && <Notice tone="danger"><span>{query.error}</span>{" "}
      <button type="button" className="font-semibold underline" disabled={query.loading} onClick={query.reload}>Try again</button></Notice>}
    {!query.data && query.loading && <p role="status" className="py-6 text-sm text-slate-600">Loading…</p>}
    {none && !query.error ? <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">{empty ?? "Nothing to show yet."}</div>
      : query.data ? children : null}
  </div>;
}

export function Pager({ pagination, onPage, disabled }: { pagination: DomainMeta["pagination"]; onPage: (page: number) => void; disabled?: boolean }) {
  if (!pagination || pagination.last_page <= 1) return null;
  return <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
    <button type="button" className={styles.secondary} disabled={disabled || pagination.current_page <= 1} onClick={() => onPage(pagination.current_page - 1)}>Previous</button>
    <span className="text-sm text-slate-600">Page {pagination.current_page} of {pagination.last_page} ({pagination.total} total)</span>
    <button type="button" className={styles.secondary} disabled={disabled || pagination.current_page >= pagination.last_page} onClick={() => onPage(pagination.current_page + 1)}>Next</button>
  </nav>;
}

export function Facts({ items, columns = "sm:grid-cols-2 lg:grid-cols-3" }: { items: [string, ReactNode][]; columns?: string }) {
  return <dl className={`grid gap-4 ${columns}`}>{items.map(([label, value]) => <div key={label} className="min-w-0">
    <dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-medium text-slate-900">{value}</dd>
  </div>)}</dl>;
}

export function Stats({ items }: { items: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{items.map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
    <dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words text-xl font-semibold text-slate-900">{value}</dd>
  </div>)}</dl>;
}

export type Column<T> = { label: string; cell: (row: T) => ReactNode };

/** The same rows as a readable list on small screens and as a table on larger ones. Use `wide` for tables with many columns. */
export function RowList<T>({ caption, columns, rows, rowKey, wide = false }: { caption: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string | number; wide?: boolean }) {
  return <>
    <ul aria-label={caption} className={`divide-y divide-slate-100 ${wide ? "xl:hidden" : "md:hidden"}`}>{rows.map((row) => <li key={rowKey(row)} className="space-y-2 py-4 text-sm first:pt-0 last:pb-0">
      {columns.map((column, index) => index === 0 ? <div key={column.label} className="break-all text-base">{column.cell(row)}</div>
        : <div key={column.label} className="flex items-start justify-between gap-4"><span className="shrink-0 text-slate-600">{column.label}</span><span className="min-w-0 break-words text-right">{column.cell(row)}</span></div>)}</li>)}</ul>
    <div className={wide ? "hidden xl:block" : "hidden md:block"}><Table caption={caption} columns={columns} rows={rows} rowKey={rowKey} /></div>
  </>;
}

/** A feature that customers may look for but Vizo cannot perform yet. Never shows a control. */
export function Unavailable({ title, children }: { title: string; children: ReactNode }) {
  return <Panel title={title} actions={<Badge label="Not available" tone="neutral" />}><div className="space-y-2 text-sm text-slate-700">{children}</div></Panel>;
}

export function Table<T>({ caption, columns, rows, rowKey }: { caption: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string | number }) {
  return <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-xl border border-slate-200">
    <table className="w-full min-w-max text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="bg-slate-50 text-xs text-slate-600"><tr>{columns.map((column) => <th key={column.label} scope="col" className="px-4 py-3 font-semibold">{column.label}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100 bg-white">{rows.map((row) => <tr key={rowKey(row)}>{columns.map((column) => <td key={column.label} className="max-w-xs break-words px-4 py-3 align-top text-slate-800">{column.cell(row)}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string, hintId?: string) => ReactNode }) {
  const id = useId();
  return <div className="min-w-0 space-y-1"><label htmlFor={id} className="block text-sm font-medium text-slate-800">{label}</label>
    {children(id, hint ? `${id}-hint` : undefined)}
    {hint && <p id={`${id}-hint`} className="text-xs text-slate-500">{hint}</p>}
  </div>;
}

/** Two-step confirmation. Sensitive operations can also require typing an exact value. */
export function Confirm({ label, message, confirmLabel = "Confirm", phrase, tone = "danger", disabled, onConfirm }: {
  label: string; message: ReactNode; confirmLabel?: string; phrase?: string; tone?: "danger" | "primary"; disabled?: boolean; onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const id = useId();
  const close = () => { setOpen(false); setTyped(""); };
  if (!open) return <button type="button" disabled={disabled} className={tone === "danger" ? styles.danger : styles.primary} onClick={() => setOpen(true)}>{label}</button>;
  return <div role="group" aria-labelledby={id} className="w-full space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
    <p id={id}>{message}</p>
    {phrase && <label className="block space-y-1"><span>Type <strong className="break-all">{phrase}</strong> to continue</span>
      <input className={styles.input} value={typed} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(event) => setTyped(event.target.value)} /></label>}
    <div className="flex flex-wrap gap-2">
      <button type="button" autoFocus={!phrase} disabled={disabled || (phrase !== undefined && typed !== phrase)} className={tone === "danger" ? styles.danger : styles.primary}
        onClick={() => { close(); onConfirm(); }}>{confirmLabel}</button>
      <button type="button" className={styles.secondary} onClick={close}>Keep as is</button>
    </div>
  </div>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="font-semibold text-indigo-700 underline-offset-2 hover:underline">{children}</Link>;
}
