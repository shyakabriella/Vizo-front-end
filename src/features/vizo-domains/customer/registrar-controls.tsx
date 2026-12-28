"use client";

import { useState } from "react";
import { z } from "zod";

import { Confirm, Feedback, Field, Notice, Panel, QueryState, styles } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { zoneSchema } from "./dns-panel";
import { useDomain } from "./domain-workspace";
import { useChangeKey } from "./registration-requests";

const changed = z.object({ id: z.number(), state: z.string() });
const uncertain = "The registrar has not confirmed this change yet. Vizo checks it again in a few minutes. Do not send it again.";

/** Changes that go to the registrar at once. Success is shown only after the registrar's own record was read back. */
function useDirectChange() {
  const { asset, reload } = useDomain();
  const action = useDomainAction();
  const [key, rotate] = useChangeKey();
  const send = (body: Record<string, unknown>, success: string, done?: () => void) => void action.run("post_api_my_domains_asset_changes", changed, { path: { asset }, body: { key, accepted: true, ...body } }, {
    onSuccess: (data) => {
      rotate();
      if (data.state === "confirmed") action.setNotice(success); else action.setError(uncertain);
      done?.();
      reload();
    },
    onError: (_, outcome) => { if (outcome === "uncertain") action.setError(uncertain); else rotate(); },
  });
  return { action, send };
}

export function NameserverForm() {
  const { asset, active, controls, linked, delegated, capabilities, detail: { domain } } = useDomain();
  const custom = domain.nameserver_mode === "custom";
  const { action, send } = useDirectChange();
  const [names, setNames] = useState("");
  const zone = useDomainQuery("get_api_my_domains_asset_feature", zoneSchema, { path: { asset, feature: "dns" }, query: { page: 1 } }, { enabled: !custom && capabilities.mode !== "disabled" });
  const reported = domain.registrar_state?.nameservers;
  const current = Array.isArray(reported) ? reported.filter((item): item is string => typeof item === "string") : zone.data?.nameservers ?? [];
  const list = names.split(/[\s,]+/).filter(Boolean);
  const canChange = controls.includes("nameservers") && active && !delegated;
  return <><Panel title="Current nameservers" description={custom ? "This domain uses the nameservers of another provider." : "This domain uses Vizo DNS."}>
    {current.length ? <ul className="space-y-2">{current.map((item) => <li key={item}><code className="break-all text-sm">{item}</code></li>)}</ul>
      : custom ? <Notice>The registrar did not report nameservers yet.</Notice> : <QueryState query={zone}><Notice>The nameservers are being prepared. This can take some minutes after registration.</Notice></QueryState>}
    {domain.dns === "delegation_pending" && <Notice tone="warning">The new nameservers are set and are not active everywhere yet. This can take up to 48 hours.</Notice>}
    <Feedback error={action.error} notice={action.notice} /></Panel>
  {canChange && custom && <Panel title="Use Vizo DNS" description="Manage DNS records here and connect a Vizo website.">
    <Notice tone="warning">Your website and email stop working if their DNS records do not exist at Vizo. Write down the records at your present provider first, switch, then add them under DNS records.</Notice>
    <Confirm tone="primary" label="Switch to Vizo DNS" confirmLabel="Switch now" phrase={domain.name} disabled={action.busy} message={`Move the DNS of ${domain.name} to Vizo?`} onConfirm={() => send({ operation: "nameservers", vizo_dns: true }, "The domain now uses Vizo DNS. It can take up to 48 hours to reach every network.")} /></Panel>}
  {canChange && <Panel title="Use other nameservers" description="Only when another provider asks you to. For a website or email elsewhere you normally just add DNS records.">
    {linked ? <Notice>This domain is connected to a Vizo website. Disconnect the website first.</Notice> : <>
      <Field label="Nameservers" hint="One on each line, at least two. For example ns1.example.com.">{(id, hint) => <textarea id={id} aria-describedby={hint} rows={4} maxLength={2000} autoCapitalize="none" spellCheck={false} className={styles.input} value={names} onChange={(event) => setNames(event.target.value)} />}</Field>
      <Confirm label="Change nameservers" confirmLabel="Change now" phrase={domain.name} disabled={action.busy || new Set(list.map((item) => item.toLowerCase())).size < 2 || list.length > 13} message={<>DNS records at Vizo stop working for this domain. Use <strong className="break-all">{list.join(", ")}</strong>?</>}
        onConfirm={() => send({ operation: "nameservers", nameservers: list }, "The registrar confirmed the new nameservers. It can take up to 48 hours to reach every network.", () => setNames(""))} /></>}</Panel>}
  </>;
}

export function LockPanel() {
  const { active, detail } = useDomain();
  const { action, send } = useDirectChange();
  const locked = detail.lock === true;
  return <Panel title="Transfer lock" description="A locked domain cannot be moved to another registrar. Keep it locked unless you are moving it.">
    <Feedback error={action.error} notice={action.notice} />
    <Confirm tone={locked ? "danger" : "primary"} label={locked ? "Unlock domain" : "Lock domain"} confirmLabel={locked ? "Unlock now" : "Lock now"} phrase={locked ? detail.domain.name : undefined} disabled={!active || action.busy} message={locked ? "Without the lock, anyone who has the transfer code can move this domain." : `Lock ${detail.domain.name} against transfers?`}
      onConfirm={() => send({ operation: "lock", enabled: !locked }, locked ? "The domain is unlocked." : "The domain is locked.")} /></Panel>;
}

/** The code is kept in memory only while this page is open. */
export function TransferCodePanel() {
  const { asset, active, detail: { domain }, reload } = useDomain();
  const action = useDomainAction();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  return <Panel title="Move this domain away from Vizo" description="Another registrar needs a secret transfer code. Showing it also unlocks the domain.">
    <Feedback error={action.error} />
    {code ? <div className="space-y-3"><Notice tone="warning">Give this code only to your new registrar. Whoever has it can take the domain. It disappears when you leave this page.</Notice>
      <p className="text-sm">Transfer code: <code data-testid="transfer-code" className="break-all rounded bg-slate-100 px-2 py-1 font-semibold">{code}</code></p>
      <p className="text-sm text-slate-600">A transfer normally takes five to seven days. Until then the domain stays here. If you change your mind, lock it again.</p>
      <button type="button" className={styles.secondary} onClick={() => { setCode(""); reload(); }}>Hide code</button></div>
    : <><p className="text-sm text-slate-600">Most domains cannot be moved in the first 60 days after registration or a previous transfer. Moving a domain does not refund it.</p>
      <Field label="Your Vizo password">{(id) => <input id={id} type="password" autoComplete="current-password" maxLength={255} className={`${styles.input} sm:max-w-sm`} value={password} onChange={(event) => setPassword(event.target.value)} />}</Field>
      <Confirm label="Show transfer code" confirmLabel="Unlock and show code" phrase={domain.name} disabled={!active || !password || action.busy} message={`Unlock ${domain.name} and show its transfer code?`}
        onConfirm={() => void action.run("post_api_my_domains_asset_transfer_code", z.object({ name: z.string(), code: z.string() }), { path: { asset }, body: { password, accepted: true } }, { onSuccess: (data) => { setPassword(""); setCode(data.code); }, onError: () => setPassword("") })} /></>}
  </Panel>;
}

const blank = { email: "", calling: "250", phone: "" };

export function ContactPanel() {
  const { asset, active, detail: { domain } } = useDomain();
  const action = useDomainAction();
  const [form, setForm] = useState(blank);
  const [key, rotate] = useChangeKey();
  const phone = form.phone.replace(/[\s()-]/g, "");
  const valid = z.email().max(254).safeParse(form.email.trim()).success && /^[1-9]\d{0,2}$/.test(form.calling) && /^\d{5,14}$/.test(phone);
  return <Panel title="Update the owner's email and phone" description="Vizo checks this change before it goes to the registrar. The registrar may email the new address to confirm it.">
    <Feedback error={action.error} notice={action.notice} />
    <div className="grid gap-4 sm:grid-cols-3"><Field label="Email address">{(id) => <input id={id} type="email" autoComplete="email" maxLength={254} className={styles.input} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />}</Field>
      <Field label="Country calling code">{(id) => <input id={id} inputMode="numeric" maxLength={3} className={styles.input} value={form.calling} onChange={(event) => setForm({ ...form, calling: event.target.value.replace(/\D/g, "") })} />}</Field>
      <Field label="Phone number">{(id) => <input id={id} type="tel" autoComplete="tel-national" maxLength={20} className={styles.input} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />}</Field></div>
    <Confirm tone="primary" label="Request contact change" confirmLabel="Send contact change" phrase={domain.name} disabled={!valid || !active || action.busy} message="The registrar sends important messages about this domain here. Is it correct?"
      onConfirm={() => void action.run("post_api_my_domains_asset_changes", changed, { path: { asset }, body: { key, operation: "contact", accepted: true, contact: { email: form.email.trim(), phone: `+${form.calling}.${phone}` } } }, { success: "Request sent. Vizo reviews it, then confirms the result with the registrar.", onSuccess: () => { rotate(); setForm(blank); } })} /></Panel>;
}
