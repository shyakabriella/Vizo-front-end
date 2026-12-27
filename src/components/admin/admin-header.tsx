"use client";

import {
  Bell,
  ChevronDown,
  Menu,
  Search,
} from "lucide-react";

import type { AuthUser } from "@/types/auth";

interface AdminHeaderProps {
  user: AuthUser;
  onOpenNavigation: () => void;
}

function initials(
  name: string,
): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase(),
    )
    .join("");
}

export function AdminHeader({
  user,
  onOpenNavigation,
}: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e6e8ef] bg-white">
      <div className="flex h-[92px] items-center px-5 sm:px-8">
        <button
          type="button"
          onClick={
            onOpenNavigation
          }
          aria-label="Open navigation"
          className="mr-3 grid size-9 place-items-center rounded-lg border border-[#e0e4ec] text-slate-500 lg:hidden"
        >
          <Menu size={17} />
        </button>

        {/* SEARCH */}
        <div className="hidden h-10 w-full max-w-[570px] items-center gap-3 rounded-md bg-[#f6f7fb] px-4 sm:flex">
          <Search
            size={15}
            strokeWidth={1.8}
            className="text-slate-400"
          />

          <input
            type="search"
            placeholder="Search"
            className="h-full min-w-0 flex-1 bg-transparent text-[12px] text-slate-700 outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="ml-auto flex items-center gap-5">
          {/* NOTIFICATION */}
          <button
            type="button"
            aria-label="Notifications"
            className="relative grid size-9 place-items-center text-slate-400 transition hover:text-slate-700"
          >
            <Bell
              size={18}
              strokeWidth={1.6}
            />

            <span className="absolute right-[5px] top-[5px] size-[6px] rounded-full bg-rose-500 ring-2 ring-white" />
          </button>

          {/* ADMIN */}
          <button
            type="button"
            className="flex items-center gap-3 text-left"
          >
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#fff2d8] text-[10px] font-semibold text-[#c77a14]">
              {initials(
                user.name,
              )}
            </div>

            <div className="hidden min-w-0 sm:block">
              <p className="max-w-[170px] truncate text-[11px] font-semibold leading-4 text-slate-800">
                {user.name}
              </p>

              <p className="text-[10px] leading-4 text-slate-400">
                Admin
              </p>
            </div>

            <ChevronDown
              size={14}
              className="hidden text-slate-400 sm:block"
            />
          </button>
        </div>
      </div>
    </header>
  );
}
