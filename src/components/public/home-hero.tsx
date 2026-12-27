import Link from "next/link";

import { domainsEnabled } from "@/features/vizo-domains/shared/purchase";

export function HomeHero() {
  return (
    <section className="relative flex min-h-[620px] items-center overflow-hidden bg-[#050816] pt-24 lg:min-h-[680px]">
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="absolute inset-0 size-full object-cover"
      >
        <source src="/viz-clean-background.mp4" type="video/mp4" />
      </video>

      <div className="absolute inset-0 bg-gradient-to-r from-[#050816]/90 via-[#050816]/55 to-[#050816]/20" />

      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:px-12">
        <div className="max-w-3xl">
          <h1 className="fade-up text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Build your online presence. Connect with AI. Reach more customers.
          </h1>

          <p
            className="fade-up mt-5 max-w-2xl text-base leading-7 text-slate-100 sm:text-lg"
            style={{ animationDelay: "150ms" }}
          >
            Vizo helps you {domainsEnabled ? "register domains, " : ""}create
            professional websites, connect your business information with AI
            assistants and search engines, and reach more customers through one
            connected platform.
          </p>

          <p
            className="fade-up mt-4 text-sm text-slate-300"
            style={{ animationDelay: "250ms" }}
          >
            {domainsEnabled ? "Domains · " : ""}Websites · AI visibility · SEO · GEO · Digital ads · Social media · Analytics
          </p>

          <div
            className="fade-up mt-8 flex flex-col gap-3 sm:flex-row"
            style={{ animationDelay: "350ms" }}
          >
            <Link
              href="/register"
              className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
            >
              Grow your business
            </Link>

            <Link
              href={domainsEnabled ? "#find-a-domain" : "/websites"}
              className="inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {domainsEnabled ? "Find a domain" : "Explore Vizo Sites"}
            </Link>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 z-10 h-1 w-full overflow-hidden bg-white/10">
        <div className="hero-progress h-full w-1/3 bg-teal-400" />
      </div>
    </section>
  );
}
