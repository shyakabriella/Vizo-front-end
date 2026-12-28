"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

import { useAuth } from "@/hooks/use-auth";
import { portfolioRow } from "../shared/schemas";
import { Badge, Facts, PageHeader, Pager, Panel, QueryState, RowList, styles, TextLink } from "../shared/ui";
import { useDomainQuery } from "../shared/use-domain";
import { sectionPath } from "./workspace-nav";

export function AccountSecurity() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const domains = useDomainQuery("get_api_my_domains", z.array(portfolioRow), { query: { page } });
  return <div className="space-y-6">
    <PageHeader title="Security" description="Protect the account that controls your domains." />
    <Panel title="Sign-in"><Facts items={[["Email address", user?.email ?? ""], ["Email verified", user?.email_verified_at ? "Yes" : "Not yet"]]} />
      <div className="flex flex-wrap gap-2"><Link href="/change-password" className={styles.secondary}>Change password</Link><Link href="/dashboard/profile" className={styles.secondary}>Open my profile</Link></div>
      <p className="text-sm text-slate-600">Vizo support never asks for your password or a transfer code. Transfers and owner changes always need a manual identity check.</p></Panel>
    <Panel title="Security of each domain"><QueryState query={domains} empty="You have no domains yet."><RowList caption="Security of each domain" rows={domains.data ?? []} rowKey={(row) => row.id} columns={[
      { label: "Domain", cell: (row) => <TextLink href={sectionPath(row.id)}>{row.name}</TextLink> }, { label: "Status", cell: (row) => <Badge value={row.lifecycle} /> }, { label: "SSL", cell: (row) => <Badge value={row.ssl} /> },
      { label: "Alerts", cell: (row) => row.sync_error ? "Provider status could not be refreshed" : "None" }, { label: "Action", cell: (row) => <TextLink href={sectionPath(row.id, "security")}>Review<span className="sr-only"> {row.name}</span></TextLink> },
    ]} /><Pager pagination={domains.pagination} disabled={domains.loading} onPage={setPage} /></QueryState></Panel>
  </div>;
}
