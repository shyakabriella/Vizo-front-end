"use client";

import { useState } from "react";
import { z } from "zod";

import { formatDate } from "../shared/format";
import { capabilitySchema, portfolioRow, requestRow } from "../shared/schemas";
import { Badge, Confirm, Feedback, Field, Notice, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink, Unavailable } from "../shared/ui";
import { useDomainAction, useDomainQuery } from "../shared/use-domain";
import { TransferIn } from "./transfer-in";
import { sectionPath } from "./workspace-nav";

export function DomainTransfers() {
  const [page, setPage] = useState(1);
  const [domainPage, setDomainPage] = useState(1);
  const [chosen, setChosen] = useState("");
  const domains = useDomainQuery("get_api_my_domains", z.array(portfolioRow), { query: { status: "active", page: domainPage } });
  const requests = useDomainQuery("get_api_my_domains_requests", z.array(requestRow), { query: { operation: "transfer", page } });
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const action = useDomainAction();
  const domain = domains.data?.find((item) => String(item.id) === chosen);

  return <div className="space-y-6">
    <PageHeader title="Transfers" description="Bring a domain to Vizo, or move one away." />
    {capabilities.data?.transfer_in === "automatic" && <TransferIn />}
    {capabilities.data?.transfer_out === "automatic" ? <Panel title="Move a domain away from Vizo" description="Open the domain to unlock it and see its secret transfer code. Your password is asked again.">
      <QueryState query={domains} empty="You have no active domain to transfer.">
        <RowList caption="Domains that can be moved" rows={domains.data ?? []} rowKey={(row) => row.id} columns={[{ label: "Domain", cell: (row) => row.name }, { label: "Expires", cell: (row) => formatDate(row.expires_at) }, { label: "Action", cell: (row) => <TextLink href={sectionPath(row.id, "security")}>Transfer code<span className="sr-only"> for {row.name}</span></TextLink> }]} />
        <Pager pagination={domains.pagination} disabled={domains.loading} onPage={setDomainPage} /></QueryState></Panel>
    : <Panel title="Transfer a domain away from Vizo" description="Vizo support handles each transfer by hand and checks your identity first. A request changes nothing by itself.">
      {capabilities.data?.mode === "fixture" && <Notice>Test mode: requests stay inside this test environment.</Notice>}
      <Feedback error={action.error} notice={action.notice} />
      <QueryState query={domains} empty="You have no active domain to transfer.">
        <Field label="Domain" hint="Most registries block a transfer during the first 60 days after registration or an earlier transfer.">{(id, hint) => <select id={id} aria-describedby={hint} className={`${styles.input} sm:max-w-md`} value={chosen} onChange={(event) => setChosen(event.target.value)}><option value="">Choose a domain</option>{domains.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}</Field>
        <Pager pagination={domains.pagination} disabled={domains.loading} onPage={(next) => { setChosen(""); setDomainPage(next); }} />
        <Confirm key={chosen} tone="primary" label="Request transfer" confirmLabel="Send transfer request" phrase={domain?.name} disabled={!domain || action.busy} message={<>Ask Vizo to help you move <strong className="break-all">{domain?.name}</strong> to another registrar?</>}
          onConfirm={() => domain && void action.run("post_api_domains_orders_id_requests", requestRow, { path: { id: domain.order_id }, body: { operation: "transfer" } }, { success: "Transfer request sent. Vizo support will contact you.", onSuccess: () => { setChosen(""); requests.reload(); }, onError: requests.reload })} />
      </QueryState>
      <p className="text-sm text-slate-600">The authorization code is given to you by support after the identity check. It is never shown here or sent in a notification.</p>
    </Panel>}
    <Panel title="Your transfer requests"><QueryState query={requests} empty="No transfer requests.">
      <RowList caption="Transfer requests" rows={requests.data ?? []} rowKey={(row) => row.id} columns={[
        { label: "Request", cell: (row) => `Transfer ${row.id}` }, { label: "Status", cell: (row) => <Badge value={row.status} /> }, { label: "Sent", cell: (row) => formatDate(row.created_at, true) }, { label: "Updated", cell: (row) => formatDate(row.updated_at, true) },
        { label: "Details", cell: (row) => <TextLink href={`/dashboard/domains/orders/${row.order_id}`}>Open order</TextLink> },
      ]} /><Pager pagination={requests.pagination} disabled={requests.loading} onPage={setPage} /></QueryState></Panel>
    {capabilities.data && capabilities.data.transfer_in !== "automatic" && <Unavailable title="Transfer a domain to Vizo"><p>Vizo cannot receive domains from another registrar yet. You can keep the domain where it is. If you have a Vizo website, open it from <TextLink href="/dashboard/domains/websites">My websites</TextLink> to see whether it can use a domain registered elsewhere.</p></Unavailable>}
  </div>;
}
