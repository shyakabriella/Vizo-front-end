import Link from "next/link";
import type { ReactNode } from "react";

import { VizoLogo } from "@/components/public/vizo-logo";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  backHref?: string;
  backLabel?: string;
}

export function AuthCard({
  title,
  description,
  children,
  footer,
  backHref = "/login",
  backLabel = "Back to sign in",
}: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6f8] px-5 py-10">
      <section className="w-full max-w-md animate-[authEnter_400ms_ease-out] rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <Link href="/" className="mb-8 inline-flex items-center gap-3">
          <VizoLogo size={36} className="size-9" />
          <span className="text-lg font-bold text-[#10104b]">Vizo</span>
        </Link>

        <h1 className="text-2xl font-bold text-[#10104b]">{title}</h1>

        <p className="mt-2 leading-6 text-slate-500">{description}</p>

        <div className="mt-6">{children}</div>

        {footer ? (
          <div className="mt-6 text-center text-sm text-slate-500">
            {footer}
          </div>
        ) : (
          <div className="mt-6 text-center">
            <Link
              href={backHref}
              className="text-sm text-teal-700 underline-offset-4 hover:underline"
            >
              {backLabel}
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
