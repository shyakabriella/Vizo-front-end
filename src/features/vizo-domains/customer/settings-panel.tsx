"use client";

import { useState } from "react";
import { z } from "zod";

import type { Capabilities } from "../shared/schemas";
import { requestRow } from "../shared/schemas";
import { Confirm, Facts, Feedback, Field, Notice, Panel, styles } from "../shared/ui";
import { useDomainAction } from "../shared/use-domain";

const changed = z.object({ id: z.number(), state: z.string() });
const services = [
  ["transfer", "Transfer away", "Vizo checks your identity before discussing a transfer. Transfer codes are never shown here or sent by message."],
  ["contacts", "Correct the registered owner", "Changing the legal owner needs a manual review and may need documents."],
  ["lock", "Change transfer lock", "Vizo asks the registrar to change the lock."],
  ["privacy", "Change registration privacy", "Availability depends on the extension and registrar."],
] as const;

export function SettingsPanel({ asset, order, domain, holder, lock, privacy, autoRenew, active, capabilities }: {
  asset: number; order: string; domain: string; holder: { name: string; company: string | null }; lock: boolean | null; privacy: string | null; autoRenew: boolean | null; active: boolean; capabilities: Capabilities;
}) {
  const action = useDomainAction();
  const [address, setAddress] = useState({ address: "", city: "", state: "", postal: "" });
  // One key per form, so sending the same form twice can never create two changes.
  const [keys, setKeys] = useState(() => ({ address: crypto.randomUUID(), renew: crypto.randomUUID() }));
  const complete = Object.values(address).every((value) => value.trim());
  const rotate = () => setKeys({ address: crypto.randomUUID(), renew: crypto.randomUUID() });
  const review = "Request sent. Vizo reviews it, then confirms the result with the registrar.";

  return <div className="space-y-6">
    <Panel title="Ownership"><Facts items={[["Registered owner", holder.name], ["Company", holder.company ?? "None"], ["Transfer lock", lock === null ? "Not reported by the registrar" : lock ? "Locked" : "Unlocked"], ["Privacy", privacy ?? "Not reported by the registrar"]]} /></Panel>
    <Feedback error={action.error} notice={action.notice} />
    <Panel title="Automatic renewal at the registrar" description="This changes a registrar setting only. It does not allow Vizo to charge you.">
      <Confirm tone="primary" label={autoRenew ? "Turn off automatic renewal" : "Turn on automatic renewal"} disabled={!active || action.busy} confirmLabel="Send request" message={`Ask Vizo to turn automatic renewal ${autoRenew ? "off" : "on"} for ${domain}?`}
        onConfirm={() => void action.run("post_api_my_domains_asset_changes", changed, { path: { asset }, body: { key: keys.renew, operation: "auto_renew", enabled: !autoRenew, accepted: true } }, { success: review, onSuccess: rotate })} /></Panel>
    <Panel title="Update the owner's postal address" description="The owner's name, email and phone cannot be changed here.">
      <div className="grid gap-4 sm:grid-cols-2">{([["address", "Street address"], ["city", "City"], ["state", "State or province"], ["postal", "Postal code"]] as const).map(([key, label]) => <Field key={key} label={label}>{(id) => <input id={id} maxLength={120} className={styles.input} value={address[key]} onChange={(event) => { const value = event.target.value; setAddress((current) => ({ ...current, [key]: value })); }} />}</Field>)}</div>
      <Confirm tone="primary" label="Request address change" confirmLabel="Send address change" phrase={domain} disabled={!complete || !active || action.busy} message="Registration records must be accurate. Confirm this is the legal owner's address."
        onConfirm={() => void action.run("post_api_my_domains_asset_changes", changed, { path: { asset }, body: { key: keys.address, operation: "address", accepted: true, address: Object.fromEntries(Object.entries(address).map(([key, value]) => [key, value.trim()])) } }, { success: review, onSuccess: () => { rotate(); setAddress({ address: "", city: "", state: "", postal: "" }); } })} /></Panel>
    <Panel title="Services handled by Vizo support" description="These are not automatic. A request opens a review and changes nothing by itself.">
      {capabilities.mode === "fixture" && <Notice>Test mode: requests stay inside this test environment.</Notice>}
      <ul className="space-y-4">{services.map(([operation, label, text]) => <li key={operation} className="space-y-2 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold">{label}</h3><p className="text-sm text-slate-600">{text}</p>
        <Confirm tone="primary" label={`Request: ${label.toLowerCase()}`} confirmLabel="Send request" phrase={["transfer", "contacts"].includes(operation) ? domain : undefined} disabled={action.busy} message={`Send this request for ${domain} to Vizo support?`}
          onConfirm={() => void action.run("post_api_domains_orders_id_requests", requestRow, { path: { id: order }, body: { operation } }, { success: "Request sent. Follow it under Activity and support." })} /></li>)}</ul>
    </Panel>
  </div>;
}
