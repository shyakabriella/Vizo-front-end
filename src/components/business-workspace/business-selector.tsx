"use client";

import {
  Building2,
  ChevronDown,
  LoaderCircle,
  Plus,
} from "lucide-react";
import Link from "next/link";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";

export function BusinessSelector() {
  const {
    businesses,
    selectedBusinessId,
    isLoading,
    selectBusiness,
  } = useBusinessWorkspace();

  if (isLoading) {
    return (
      <div className="flex h-11 w-full max-w-[560px] items-center gap-3 rounded-lg bg-[#f7f8fc] px-4 text-sm text-slate-400">
        <LoaderCircle
          className="animate-spin text-indigo-500"
          size={16}
        />
        Loading businesses
      </div>
    );
  }

  if (businesses.length === 0) {
    return (
      <Link
        href="/dashboard/businesses/create"
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-sm font-semibold text-white hover:bg-indigo-600"
      >
        <Plus size={16} />
        Create business
      </Link>
    );
  }

  return (
    <div className="relative w-full max-w-[560px]">
      <Building2
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        size={16}
      />

      <select
        aria-label="Select business"
        value={selectedBusinessId ?? ""}
        onChange={(event) => {
          if (document.querySelector("[data-unsaved=true]") && !window.confirm("Switch businesses without saving website changes?")) return;
          const publicId = event.target.value;
          const url = new URL(window.location.href);
          if (url.pathname === "/dashboard/visibility-audit" && url.searchParams.has("business")) {
            url.searchParams.set("business", publicId);
            window.history.replaceState(null, "", url);
          }
          selectBusiness(publicId);
        }}
        className="h-11 w-full appearance-none rounded-lg border border-transparent bg-[#f7f8fc] py-2 pl-11 pr-10 text-[13px] font-medium text-slate-700 outline-none transition focus:border-indigo-200 focus:bg-white focus:ring-2 focus:ring-indigo-50"
      >
        {businesses.map((business) => (
          <option
            key={business.public_id}
            value={business.public_id}
          >
            {business.name}
          </option>
        ))}
      </select>

      <ChevronDown
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
        size={15}
      />
    </div>
  );
}
