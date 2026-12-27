"use client";

import { UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { api } from "@/lib/api";
import { useRequest } from "@/features/vizo-sites/ui";

export function CommerceWorkspaceLink({ active, onNavigate }: { active: boolean; onNavigate: () => void }) {
  const { selectedBusinessId } = useBusinessWorkspace();
  const access = useRequest(useCallback(async (signal: AbortSignal) => {
    if (!selectedBusinessId) return false;
    const result = await api.get<{ data: { can_view: boolean } }>(
      `/businesses/${encodeURIComponent(selectedBusinessId)}/commerce/configuration?access=1`, { signal },
    );
    return result.data.data.can_view === true;
  }, [selectedBusinessId]));
  if (!access?.value) return null;

  return <Link href="/dashboard/commerce" prefetch={false} aria-current={active ? "page" : undefined} onClick={onNavigate}
    className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold transition ${active
      ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
    <UtensilsCrossed size={17} aria-hidden="true" />
    <span>Restaurant orders</span>
  </Link>;
}
