import Link from "next/link";

import { PublicDomainMarketplace } from "@/features/vizo-domains/public/public-marketplace";

export function HomeDomainSearch() {
  return (
    <section
      id="find-a-domain"
      aria-labelledby="home-domains"
      className="scroll-mt-6 bg-[#f5f7fa] px-5 py-16 sm:px-8 lg:px-12 lg:py-20"
    >
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-teal-700">Vizo Domains</p>
          <h2
            id="home-domains"
            className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl"
          >
            Every great idea starts with a domain.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Search, register and manage your domain with Vizo. No business
            listing or Vizo website required.
          </p>
        </div>

        <div className="mt-8">
          <PublicDomainMarketplace compact />
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Questions about DNS, hosting or renewals?{" "}
          <Link
            href="/domains"
            className="font-semibold text-teal-700 underline underline-offset-4"
          >
            Read more about Vizo Domains
          </Link>
        </p>
      </div>
    </section>
  );
}
