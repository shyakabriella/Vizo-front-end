import { Globe2, KeyRound, ServerCog, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { domainFaq } from "@/features/vizo-domains/public/content";
import { PublicDomainMarketplace } from "@/features/vizo-domains/public/public-marketplace";
import { authPath, domainsEnabled, domainSearchEnabled, domainSearchPath } from "@/features/vizo-domains/shared/purchase";

const url = "https://www.vizomap.com/domains";
const title = "Search and register a domain name";
const description = "Search, register and manage your domain with Vizo. Prices in Rwandan francs. No registered business or Vizo website needed.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title: `${title} | Vizo`, description, url, siteName: "Vizo", type: "website" },
};

const information = [
  { icon: Globe2, title: "Registration", text: "Choose a name, confirm the final price, give the owner's contact details and pay. You can follow every step from your account." },
  { icon: ServerCog, title: "DNS and hosting", text: "Point your domain to any hosting or email company by adding its DNS records. You can also connect a Vizo business website." },
  { icon: KeyRound, title: "Ownership", text: "The domain belongs to your own account. It stays yours whether or not you have a business on Vizo." },
  { icon: ShieldCheck, title: "Safe checkout", text: "A search is free and never charges you. Availability is checked again before the domain is registered." },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebPage", "@id": url, url, name: title, description },
    { "@type": "Service", name: "Domain name registration", serviceType: "Domain name registration", url, provider: { "@type": "Organization", name: "Vizo", url: "https://www.vizomap.com" } },
    { "@type": "FAQPage", mainEntity: domainFaq.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
  ],
};

export default function PublicDomainsPage() {
  if (!domainsEnabled) notFound();
  if (!domainSearchEnabled) redirect(domainSearchPath);

  return <main className="bg-white">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <section className="bg-[#07152b] px-5 pb-28 pt-36 text-white sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">Find the perfect domain for your business or idea.</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">Search, register and manage your domain with Vizo. You do not need a registered business or a Vizo website to get started.</p>
      </div>
    </section>

    <div className="mx-auto -mt-16 max-w-5xl px-5 pb-16 sm:px-8"><PublicDomainMarketplace /></div>

    <section aria-labelledby="domain-information" className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1400px]">
        <h2 id="domain-information" className="text-3xl font-bold text-[#10104b]">What you get with a Vizo domain</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{information.map(({ icon: Icon, title: heading, text }) => <li key={heading} className="rounded-xl border border-slate-200 bg-white p-6">
          <Icon aria-hidden className="size-6 text-teal-600" /><h3 className="mt-4 font-semibold text-[#10104b]">{heading}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
        </li>)}</ul>
      </div>
    </section>

    <section aria-labelledby="domain-faq" className="px-5 py-16 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <h2 id="domain-faq" className="text-3xl font-bold text-[#10104b]">Common questions</h2>
        <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">{domainFaq.map((item) => <details key={item.question} className="py-4">
          <summary className="cursor-pointer font-semibold text-[#10104b]">{item.question}</summary><p className="mt-3 text-sm leading-6 text-slate-600">{item.answer}</p>
        </details>)}</div>
      </div>
    </section>

    <section aria-labelledby="domain-help" className="bg-[#07152b] px-5 py-14 text-white sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6">
        <div><h2 id="domain-help" className="text-2xl font-bold">Need help, or already have a domain?</h2><p className="mt-2 text-sm text-slate-200">Contact our team, or sign in to manage DNS, invoices and renewals.</p></div>
        <div className="flex flex-wrap gap-3"><Link href="/contact" className="inline-flex h-12 items-center rounded-md bg-teal-400 px-6 text-sm font-semibold text-[#06121d] hover:bg-teal-300">Contact support</Link>
          <Link href={authPath("/login", "/dashboard/domains/portfolio")} className="inline-flex h-12 items-center rounded-md border border-white/40 px-6 text-sm font-semibold hover:bg-white/10">Manage my domains</Link></div>
      </div>
    </section>
  </main>;
}
