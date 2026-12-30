"use client";

import {
  BarChart3,
  BookOpenText,
  Building2,
  Clock3,
  CreditCard,
  FileCheck2,
  Globe2,
  ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  LoaderCircle,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  SearchCheck,
  Server,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { BusinessNotificationMenu } from "@/components/business-workspace/business-notification-menu";
import { BusinessSelector } from "@/components/business-workspace/business-selector";
import { BusinessWorkspaceProvider, useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { CommerceWorkspaceLink } from "@/features/commerce/workspace-link";
import { isWorkspace } from "@/features/vizo-domains/customer/workspace-nav";
import { WorkspaceSidebar } from "@/features/vizo-domains/customer/workspace-sidebar";
import { authPath, businessStart, createBusinessPath, customerDashboard, domainsEnabled, safeReturnPath, usesDomainDashboard } from "@/features/vizo-domains/shared/purchase";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@/types/auth";

const navigationGroups = [
  {
    label: "Menu",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        href: "/dashboard/business-profile",
        label: "Business profile",
        icon: Building2,
      },
      {
        href: "/dashboard/locations",
        label: "Locations",
        icon: MapPin,
      },
      {
        href: "/dashboard/opening-hours",
        label: "Opening hours",
        icon: Clock3,
      },
      {
        href: "/dashboard/services",
        label: "Services & prices",
        icon: UtensilsCrossed,
      },
      {
        href: "/dashboard/commerce",
        label: "Restaurant orders",
        icon: UtensilsCrossed,
      },
      {
        href: "/dashboard/media",
        label: "Media",
        icon: ImageIcon,
      },
      {
        href: "/dashboard/knowledge",
        label: "Knowledge entries",
        icon: BookOpenText,
      },
    ],
  },
  {
    label: "Visibility",
    items: [
      {
        href: "/dashboard/website",
        label: "My Website",
        icon: Globe2,
      },
      ...(process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED === "true" ? [{
        href: "/dashboard/domains",
        label: "Domains",
        icon: Globe2,
      }] : []),
      {
        href: "/dashboard/cloud",
        label: "Cloud servers",
        icon: Server,
      },
      {
        href: "/dashboard/website-connect",
        label: "Website Connect",
        icon: Globe2,
      },
      {
        href: "/dashboard/publication",
        label: "Publication",
        icon: FileCheck2,
      },
      {
        href: "/dashboard/visibility-audit",
        label: "Visibility audit",
        icon: SearchCheck,
      },
      {
        href: "/dashboard/growth",
        label: "Business growth",
        icon: BarChart3,
      },
      {
        href: "/dashboard/analytics",
        label: "Analytics",
        icon: BarChart3,
      },
      {
        href: "/dashboard/advertising",
        label: "Advertising",
        icon: Megaphone,
      },
    ],
  },
  {
    label: "Account",
    items: [
      ...(process.env.NEXT_PUBLIC_VIZO_CUSTOMERS_ENABLED === "true" ? [{
        href: "/dashboard/customers",
        label: "Customers & commissions",
        icon: Users,
      }] : []),
      {
        href: "/dashboard/team",
        label: "Team members",
        icon: Users,
      },
      {
        href: "/dashboard/billing",
        label: "Subscription & billing",
        icon: CreditCard,
      },
      {
        href: "/dashboard/support",
        label: "Help & Support",
        icon: LifeBuoy,
      },
    ],
  },
];

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const {
    user,
    isLoading,
    isAuthenticated,
    logout,
  } = useAuth();

  const leaving = useRef(false);
  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (!isAdminRoute && !isLoading && !isAuthenticated) {
      // An expired session returns to the same Domains page. Signing out on purpose does not.
      router.replace(authPath("/login", leaving.current ? null : safeReturnPath(pathname + window.location.search)));
    }
  }, [
    isAdminRoute,
    isAuthenticated,
    isLoading,
    pathname,
    router,
  ]);

  if (isAdminRoute) {
    return children;
  }

  if (isLoading || !isAuthenticated || !user) {
    return <WorkspaceLoading />;
  }

  async function handleLogout() {
    leaving.current = true;
    await logout();
    router.replace("/login");
  }

  return (
    <BusinessWorkspaceProvider>
      <DashboardShell user={user} onLogout={handleLogout}>{children}</DashboardShell>
    </BusinessWorkspaceProvider>
  );
}

function WorkspaceLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f7f8fc]">
      <div className="text-center text-slate-500">
        <LoaderCircle
          className="mx-auto animate-spin text-indigo-500"
          size={28}
        />

        <p className="mt-3 text-sm">
          Loading your workspace...
        </p>
      </div>
    </div>
  );
}

function DashboardShell({ user, onLogout, children }: { user: User; onLogout: () => Promise<void>; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { businesses, hasLoaded, error } = useBusinessWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const domainCustomer = usesDomainDashboard(user, hasLoaded && !error ? businesses.length : null);
  // Domains have their own menu. People without a business see it everywhere, except while they add one.
  const startingBusiness = pathname === createBusinessPath && user.roles.includes("business_owner");
  const workspace = !startingBusiness && (domainCustomer || (domainsEnabled && isWorkspace(pathname)));
  const accountLabel = isAdmin ? "Admin" : domainCustomer && !startingBusiness ? "Domain customer" : "Business user";
  // Never show the wrong dashboard first: wait for the first answer about businesses.
  const leavingHome = hasLoaded && domainCustomer && pathname === "/dashboard";

  useEffect(() => {
    if (leavingHome) router.replace(pathname + window.location.search === businessStart ? createBusinessPath : customerDashboard);
  }, [leavingHome, pathname, router]);

  if (leavingHome || (domainsEnabled && !hasLoaded)) return <WorkspaceLoading />;

  // The domain menu is longer, so its bars are lower and every entry stays in view.
  const barHeight = workspace ? "h-[72px]" : "h-[92px]";

  const sidebar = (
    <aside className="flex h-full flex-col border-r border-[#e6e8f0] bg-[#fafbfe] text-slate-700">
      <div className={`flex shrink-0 items-center justify-between border-b border-[#e6e8f0] px-5 ${barHeight}`}>
        <Link
          href={workspace ? "/dashboard/domains" : "/dashboard"}
          className="flex items-center gap-3"
        >
          <div className="grid size-9 place-items-center rounded-full bg-indigo-500 text-sm font-bold text-white shadow-sm">
            V
          </div>

          <div>
            <p className="text-[15px] font-bold leading-none text-indigo-600">
              VIZO
            </p>

            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {workspace ? "Domains" : "Business Visibility"}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label={workspace ? "Vizo Domains" : "Dashboard"} className={`min-h-0 flex-1 overflow-y-auto px-4 ${workspace ? "py-3" : "py-5"}`}>
        {workspace ? <WorkspaceSidebar pathname={pathname} domainCustomer={domainCustomer} onNavigate={() => setMobileOpen(false)} /> : navigationGroups.map((group) => (
          <div
            key={group.label}
            className="mb-6 last:mb-0"
          >
            <p className="px-3 pb-2.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-slate-400">
              {group.label}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(
                      `${item.href}/`,
                    ));

                if (item.href === "/dashboard/commerce") {
                  return <CommerceWorkspaceLink key={item.href} active={active} onNavigate={() => setMobileOpen(false)} />;
                }

                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() =>
                      setMobileOpen(false)
                    }
                    className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold transition ${
                      active
                        ? "bg-indigo-50 text-indigo-500"
                        : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      size={17}
                      strokeWidth={1.7}
                      className={
                        active
                          ? "text-indigo-500"
                          : "text-slate-400"
                      }
                    />

                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {isAdmin ? (
          <div className="border-t border-slate-200 pt-4">
            <Link
              href="/admin"
              onClick={() =>
                setMobileOpen(false)
              }
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <ShieldCheck
                size={17}
                className="text-slate-400"
              />
              Administration
            </Link>
          </div>
        ) : null}
      </nav>

      <div className={`shrink-0 border-t border-[#e6e8f0] ${workspace ? "p-2" : "p-4"}`}>
        <div className={workspace ? "flex items-center justify-between gap-2 px-2" : "rounded-xl border border-[#e6e8f0] bg-white p-3"}>
          <Link
            href="/dashboard/profile"
            className="flex min-w-0 items-center gap-3"
          >
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#fff1d8] text-xs font-bold text-[#b97820]">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-slate-800">
                {user.name}
              </p>

              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {accountLabel}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => void onLogout()}
            className={`flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 ${workspace ? "shrink-0 px-3" : "mt-3 w-full"}`}
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </div>
    </aside>
  );

  return (
      <div className="min-h-screen bg-[#f7f8fc] font-sans lg:flex">
        <div className="fixed inset-y-0 left-0 z-40 hidden w-[252px] lg:block">
          {sidebar}
        </div>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-slate-950/30"
              aria-label="Close navigation"
              onClick={() =>
                setMobileOpen(false)
              }
            />

            <div className="relative h-full w-[86%] max-w-[252px]">
              {sidebar}
            </div>
          </div>
        ) : null}

        <div className="min-w-0 flex-1 lg:ml-[252px]">
          <header className={`sticky top-0 z-30 flex items-center justify-between gap-5 border-b border-[#e6e8f0] bg-white px-5 sm:px-8 ${barHeight}`}>
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setMobileOpen(true)
                }
                className="grid size-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu size={19} />
              </button>

              {workspace ? <span className="font-semibold text-slate-800">Vizo Domains</span> : <BusinessSelector />}
            </div>

            <div className="flex shrink-0 items-center gap-5">
              <BusinessNotificationMenu />

              <Link
                href="/dashboard/profile"
                className="hidden items-center gap-3 sm:flex"
              >
                <div className="grid size-9 place-items-center rounded-full bg-[#fff1d8] text-xs font-bold text-[#b97820]">
                  {user.name.charAt(0).toUpperCase()}
                </div>

                <div className="max-w-36">
                  <p className="truncate text-[13px] font-semibold text-slate-800">
                    {user.name}
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {accountLabel}
                  </p>
                </div>
              </Link>
            </div>
          </header>

          <main className="px-5 py-7 sm:px-8 sm:py-7">
            {children}
          </main>
        </div>
      </div>
  );
}
