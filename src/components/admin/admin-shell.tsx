"use client";

import {
  LoaderCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useEffect,
  useState,
} from "react";

import { AdminFooter } from "@/components/admin/admin-footer";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { useAuth } from "@/hooks/use-auth";

export function AdminShell({
  children,
}: {
  children: ReactNode;
}) {
  const router =
    useRouter();

  const {
    user,
    isLoading,
    logout,
  } = useAuth();

  const [
    navigationOpen,
    setNavigationOpen,
  ] = useState(false);

  const isSuperAdmin =
    user?.roles.includes(
      "super_admin",
    ) ?? false;

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!user) {
      router.replace(
        "/login",
      );
      return;
    }

    if (!isSuperAdmin) {
      router.replace(
        "/dashboard",
      );
    }
  }, [
    isLoading,
    isSuperAdmin,
    router,
    user,
  ]);

  async function handleLogout() {
    await logout();

    router.replace(
      "/login",
    );
  }

  if (
    isLoading ||
    !user ||
    !isSuperAdmin
  ) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f7fb]">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-indigo-500"
            size={28}
          />

          <p className="mt-3 text-[13px] text-slate-500">
            Loading administration...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <AdminSidebar
        user={user}
        open={navigationOpen}
        onClose={() =>
          setNavigationOpen(
            false,
          )
        }
        onLogout={
          handleLogout
        }
      />

      <div className="flex min-h-screen flex-col lg:pl-[252px]">
        <AdminHeader
          user={user}
          onOpenNavigation={() =>
            setNavigationOpen(
              true,
            )
          }
        />

        <main className="flex-1">
          {children}
        </main>

        <AdminFooter />
      </div>
    </div>
  );
}
