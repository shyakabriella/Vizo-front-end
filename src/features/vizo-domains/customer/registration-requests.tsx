"use client";

import { useState } from "react";
import { z } from "zod";

import { requestRow } from "../shared/schemas";
import { Confirm, Feedback, Field, Notice, Panel, styles } from "../shared/ui";
import { useDomainAction } from "../shared/use-domain";
import { useDomain } from "./domain-workspace";

const changed = z.object({ id: z.number(), state: z.string() });
const review = "Request sent. Vizo reviews it, then confirms the result with the registrar.";
const services = {
  transfer: ["Transfer away and authorization code", "Vizo checks your identity first. Support then gives you the authorization code. It is never shown here or sent in a notification."],
  contacts: ["Correct the registered owner", "Changing the legal owner needs a manual review and may need documents."],
  lock: ["Change transfer lock", "Vizo asks the registrar to change the lock."],
  privacy: ["Change registration privacy", "Availability depends on the extension and registrar."],
} as const;

/** Work done by Vizo support. A request opens a review and changes nothing by itself. */
export function ServiceRequests({ operations }: { operations: (keyof typeof services)[] }) {
  const { detail: { domain }, capabilities } = useDomain();
  const action = useDomainAction();
  if (!domain.order_id) return null;
  const order = domain.order_id;
  return <Panel title="Changes handled by Vizo support" description="These are not automatic. A request opens a review and changes nothing by itself.">
    {capabilities.mode === "fixture" && <Notice>Test mode: requests stay inside this test environment.</Notice>}
    <Feedback error={action.error} notice={action.notice} />
    <ul className="divide-y divide-slate-100">{operations.map((operation) => { const [label, text] = services[operation]; return <li key={operation} className="space-y-2 py-4 first:pt-0 last:pb-0"><h3 className="text-sm font-semibold">{label}</h3><p className="text-sm text-slate-600">{text}</p>
      <Confirm tone="primary" label={`Request: ${label.toLowerCase()}`} confirmLabel="Send request" phrase={["transfer", "contacts"].includes(operation) ? domain.name : undefined} disabled={action.busy} message={`Send this request for ${domain.name} to Vizo support?`}
        onConfirm={() => void action.run("post_api_domains_orders_id_requests", requestRow, { path: { id: order }, body: { operation } }, { success: "Request sent. Follow it on the Support page." })} /></li>; })}</ul>
  </Panel>;
}

/** One key per form, so sending the same form twice can never create two changes. */
export function useChangeKey() {
  const [key, setKey] = useState(() => crypto.randomUUID());
  return [key, () => setKey(crypto.randomUUID())] as const;
}

export function AutoRenewPanel() {
  const { asset, active, detail: { domain } } = useDomain();
  const action = useDomainAction();
  const [key, rotate] = useChangeKey();
  const on = domain.registrar_state?.auto_renew === true;
  return <Panel title="Automatic renewal at the registrar" description="This changes a registrar setting only, after a review by Vizo. It does not allow Vizo to charge you.">
    <Feedback error={action.error} notice={action.notice} />
    <Confirm tone="primary" label={on ? "Turn off automatic renewal" : "Turn on automatic renewal"} disabled={!active || action.busy} confirmLabel="Send request" message={`Ask Vizo to turn automatic renewal ${on ? "off" : "on"} for ${domain.name}?`}
      onConfirm={() => void action.run("post_api_my_domains_asset_changes", changed, { path: { asset }, body: { key, operation: "auto_renew", enabled: !on, accepted: true } }, { success: review, onSuccess: rotate })} /></Panel>;
}

const blank = { address: "", city: "", state: "", postal: "" };

export function AddressPanel() {
  const { asset, active, detail: { domain } } = useDomain();
  const action = useDomainAction();
  const [address, setAddress] = useState(blank);
  const [key, rotate] = useChangeKey();
  const complete = Object.values(address).every((value) => value.trim());
  return <Panel title="Update the owner's postal address" description="Vizo checks this change before it goes to the registrar. The owner's name cannot be changed here.">
    <Feedback error={action.error} notice={action.notice} />
    <div className="grid gap-4 sm:grid-cols-2">{([["address", "Street address"], ["city", "City"], ["state", "State or province"], ["postal", "Postal code"]] as const).map(([field, label]) => <Field key={field} label={label}>{(id) => <input id={id} maxLength={120} className={styles.input} value={address[field]} onChange={(event) => { const value = event.target.value; setAddress((current) => ({ ...current, [field]: value })); }} />}</Field>)}</div>
    <Confirm tone="primary" label="Request address change" confirmLabel="Send address change" phrase={domain.name} disabled={!complete || !active || action.busy} message="Registration records must be accurate. Confirm this is the legal owner's address."
      onConfirm={() => void action.run("post_api_my_domains_asset_changes", changed, { path: { asset }, body: { key, operation: "address", accepted: true, address: Object.fromEntries(Object.entries(address).map(([field, value]) => [field, value.trim()])) } }, { success: review, onSuccess: () => { rotate(); setAddress(blank); } })} /></Panel>;
}
