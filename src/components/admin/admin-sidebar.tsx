"use client";

import {
  LogOut,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { adminNavigation } from "@/config/admin-navigation";
import type { AuthUser } from "@/types/auth";

interface AdminSidebarProps {
  user: AuthUser;
  open: boolean;
  onClose: () => void;
  onLogout: () => void | Promise<void>;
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

export function AdminSidebar({
  user,
  open,
  onClose,
  onLogout,
}: AdminSidebarProps) {
  const pathname =
    usePathname();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKey(
      event: KeyboardEvent,
    ) {
      if (
        event.key === "Escape"
      ) {
        onClose();
      }
    }

    document.addEventListener(
      "keydown",
      handleKey,
    );

    document.body.style.overflow =
      "hidden";

    return () => {
      document.removeEventListener(
        "keydown",
        handleKey,
      );

      document.body.style.overflow =
        "";
    };
  }, [open, onClose]);

  function active(
    href: string,
  ): boolean {
    if (href === "/admin") {
      return pathname === "/admin";
    }

    return pathname.startsWith(
      href,
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-950/25 transition lg:hidden ${
          open
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-[#e5e8ef] bg-[#fafbfe] transition-transform duration-200 lg:translate-x-0 ${
          open
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        {/* LOGO */}
        <div className="flex h-[92px] shrink-0 items-center justify-between border-b border-[#e5e8ef] px-5">
          <Link
            href="/admin"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#6267ef] text-[14px] font-semibold text-white shadow-sm">
              V
            </div>

            <div>
              <p className="text-[16px] font-semibold leading-none text-[#5f63ef]">
                VIZO
              </p>

              <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Administration
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={17} />
          </button>
        </div>

        {/* MENU */}
        <nav className="flex-1 overflow-y-auto px-4 py-5">
          {adminNavigation.map(
            (group) => (
              <div
                key={group.title}
                className="mb-6"
              >
                <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-slate-400">
                  {group.title}
                </p>

                <div className="mt-2.5 space-y-1">
                  {group.items.map(
                    (item) => {
                      const isActive =
                        active(
                          item.href,
                        );

                      const Icon =
                        item.icon;

                      return (
                        <Link
                          key={
                            item.href
                          }
                          href={
                            item.href
                          }
                          onClick={
                            onClose
                          }
                          className={`flex h-[46px] items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition ${
                            isActive
                              ? "bg-[#eceefe] text-[#6267ef]"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                        >
                          <Icon
                            size={17}
                            strokeWidth={
                              1.7
                            }
                            className={
                              isActive
                                ? "text-[#6267ef]"
                                : "text-slate-400"
                            }
                          />

                          <span className="truncate">
                            {
                              item.label
                            }
                          </span>
                        </Link>
                      );
                    },
                  )}
                </div>
              </div>
            ),
          )}
        </nav>

        {/* USER */}
        <div className="shrink-0 border-t border-[#e5e8ef] bg-[#fafbfe] p-4">
          <div className="rounded-xl border border-[#dfe3ec] bg-white p-3 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fff2d8] text-[11px] font-semibold text-[#c77a14]">
                {initials(
                  user.name,
                )}
              </div>

              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-slate-900">
                  {user.name}
                </p>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  Super admin
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void onLogout()
              }
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#dfe3ec] bg-white text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut
                size={14}
              />

              Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
