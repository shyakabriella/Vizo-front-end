"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

import { DomainOverview } from "@/features/vizo-sites/domains";
import { connectionState } from "../shared/status";
import { Badge, Confirm, Facts, Feedback, Notice, Panel, styles, TextLink } from "../shared/ui";
import { useDomainAction } from "../shared/use-domain";
import { BusinessPicker, type Business } from "./business-choice";
import { sectionPath } from "./workspace-nav";

const result = z.object({ connection: z.string(), site_domain: z.string().nullable(), txt_name: z.string(), challenge: z.string().nullable() });
type Use = "none" | "vizo" | "external" | "create";
const uses: [Use, string, string][] = [["none", "Nothing for now", "Keep the domain without a website."], ["vizo", "A Vizo website", "Connect a website of a business you own on Vizo."], ["external", "A website hosted elsewhere", "Keep your hosting company and point the domain to it."], ["create", "A new Vizo website", "Create one first. This is optional."]];
type Action = "connect" | "verify" | "check" | "primary" | "disconnect" | "rotate";
const messages: Record<Action, string> = { connect: "Connection started.", verify: "Ownership check completed.", check: "DNS check completed.", primary: "This is now the primary domain.", disconnect: "Domain disconnected. The website keeps its Vizo address.", rotate: "A new verification record was created." };

export function WebsitePanel({ asset, domain, connection, linked, business, active, onChange }: { asset: number; domain: string; connection: string; linked: boolean; business: Business | null; active: boolean; onChange: () => void }) {
  const [picked, setPicked] = useState<Business | null>(null);
  const [latest, setLatest] = useState<z.infer<typeof result> | null>(null);
  const [version, setVersion] = useState(0);
  const action = useDomainAction();
  const [use, setUse] = useState<Use>("none");
  const state = connectionState(connection);

  function run(name: Action, target: Business) {
    void action.run("post_api_my_domains_asset_website", result, { path: { asset }, body: { business_id: target.id, action: name } }, {
      success: messages[name], onSuccess: (data) => { setLatest(data); setVersion((value) => value + 1); onChange(); }, onError: onChange,
    });
  }

  return <Panel title="Website connection">
    <div className="flex flex-wrap items-center gap-3"><Badge label={state.label} tone={state.tone} />{business && <span className="text-sm">{business.name}</span>}</div>
    <Feedback error={action.error} notice={action.notice} />
    {!active && <Notice tone="warning">Only an active domain can be connected.</Notice>}
    {linked && business ? <>
      <dl><DomainOverview key={`${business.public_id}-${version}`} business={business.public_id} /></dl>
      <p className="text-sm text-slate-600">The website stays available at its Vizo address while this domain is being connected. <TextLink href="/dashboard/website">Open website settings</TextLink></p>
      {latest?.challenge && connection === "verification_required" && <Facts columns="sm:grid-cols-1" items={[["TXT record name", <code key="n">{latest.txt_name}</code>], ["TXT record value", <code key="v" className="break-all">{latest.challenge}</code>]]} />}
      <div className="flex flex-wrap gap-2">
        {connection === "requested" && <button type="button" className={styles.primary} disabled={!active || action.busy} onClick={() => run("connect", business)}>Start connection</button>}
        {connection === "verification_required" && <><button type="button" className={styles.primary} disabled={!active || action.busy} onClick={() => run("verify", business)}>Verify ownership</button><button type="button" className={styles.secondary} disabled={!active || action.busy} onClick={() => run("rotate", business)}>New verification record</button></>}
        {["dns_required", "tls_required"].includes(connection) && <button type="button" className={styles.primary} disabled={!active || action.busy} onClick={() => run("check", business)}>{connection === "dns_required" ? "Check DNS" : "Check connection"}</button>}
        {connection === "connected" && <button type="button" className={styles.secondary} disabled={!active || action.busy} onClick={() => run("primary", business)}>Set as primary domain</button>}
        <Confirm label="Disconnect" confirmLabel="Disconnect domain" disabled={action.busy} message={<>Disconnect <strong className="break-all">{domain}</strong> from {business.name}? Visitors using this domain will no longer reach the website.</>} onConfirm={() => run("disconnect", business)} />
      </div>
      {connection === "tls_required" && <Notice>SSL is issued after DNS is verified. It is shown as active only when the certificate has been checked.</Notice>}
    </> : <>
      <fieldset className="space-y-2"><legend className="mb-2 text-sm font-medium">What should this domain open?</legend>{uses.map(([value, label, text]) =>
        <label key={value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm has-checked:border-indigo-500 has-checked:bg-indigo-50"><input type="radio" name="domain-use" className="mt-1" checked={use === value} onChange={() => setUse(value)} /><span><strong className="block">{label}</strong><span className="text-slate-600">{text}</span></span></label>)}</fieldset>
      {use === "none" && <p className="text-sm text-slate-600">You have nothing to do. The domain stays registered to you, and you can choose a website at any time.</p>}
      {use === "external" && <div className="space-y-3 text-sm text-slate-700"><p>Ask your hosting company for its IP address or host name. Then add an A record for @ and a CNAME record for www.</p><Link href={sectionPath(asset, "dns")} className={styles.primary}>Open DNS records</Link></div>}
      {use === "create" && <div className="space-y-3 text-sm text-slate-700"><p>A Vizo website is made from a business profile. Create the business, prepare its website, then come back here to connect this domain.</p><Link href="/dashboard/businesses/create" className={styles.primary}>Create a business and website</Link></div>}
      {use === "vizo" && <>
      <p className="text-sm text-slate-600">Choose one of your businesses with a Vizo website. Its current address keeps working.</p>
      <BusinessPicker name="website-business" value={picked} onChange={setPicked} />
      <button type="button" className={styles.primary} disabled={!picked || !active || action.busy} onClick={() => picked && run("connect", picked)}>{picked ? `Connect to ${picked.name}` : "Choose a website"}</button>
      </>}
    </>}
  </Panel>;
}
