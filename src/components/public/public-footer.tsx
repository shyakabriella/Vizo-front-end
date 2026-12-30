import Link from "next/link";

import { VizoLogo } from "@/components/public/vizo-logo";
import { emailLink, phoneLink, place, vizo, whatsappLink } from "@/config/vizo";
import { authPath, domainsEnabled, domainSearchPath, domainSearchEnabled } from "@/features/vizo-domains/shared/purchase";

const footerGroups = [
  ...(domainsEnabled
    ? [
        {
          title: "Domains",
          links: [
            { label: "Domain search", href: domainSearchPath },
            { label: "Domain registration", href: domainSearchEnabled ? "/domains#domain-information" : domainSearchPath },
            { label: "Domain management", href: authPath("/login", "/dashboard/domains/portfolio") },
            { label: "Domain questions", href: domainSearchEnabled ? "/domains#domain-faq" : domainSearchPath },
          ],
        },
      ]
    : []),
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "Pricing", href: "/pricing" },
      { label: "Vizo Sites", href: "/websites" },
      { label: "Cloud servers", href: "/cloud" },
      { label: "Business directory", href: "/business" },
      { label: "Business audit", href: "/audit" },
      { label: "Website Connect", href: "/solutions#website-connect" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Business visibility", href: "/solutions" },
      { label: "AI visibility", href: "/solutions#ai-visibility" },
      { label: "Structured data", href: "/solutions#structured-data" },
      { label: "Visibility analytics", href: "/solutions#analytics" },
      { label: "Business profiles", href: "/solutions#business-profile" },
    ],
  },
  {
    title: "Business types",
    links: [
      { label: "Hotels", href: "/solutions/hotels" },
      { label: "Restaurants", href: "/solutions/restaurants" },
      { label: "Salons and spas", href: "/solutions/salons" },
      { label: "Retail businesses", href: "/solutions/retail" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Vizo", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Help centre", href: "/help" },
      { label: "Sign in", href: "/login" },
    ],
  },
];

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_3fr]">
          <div className="max-w-sm">
            <Link href="/" className="flex items-center gap-2">
              <VizoLogo size={32} className="size-8" />
              <span className="text-xl font-semibold text-white">Vizo</span>
            </Link>

            <p className="mt-4 text-sm leading-6 text-slate-400">
              Vizo helps businesses keep their information accurate and
              published, so AI assistants and search engines can recommend them.
            </p>

            <address className="mt-4 space-y-2 text-sm not-italic text-slate-400">
              <p>{place}</p>
              <p>
                Phone:{" "}
                <a href={phoneLink} className="hover:text-white">{vizo.phone.label}</a>
              </p>
              <p>
                WhatsApp:{" "}
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="Message Vizo on WhatsApp" className="hover:text-white">
                  {vizo.whatsapp.label}
                </a>
              </p>
              <p>
                Email:{" "}
                <a href={emailLink()} className="break-all hover:text-white">{vizo.email}</a>
              </p>
            </address>

            {vizo.socialProfiles.length > 0 ? (
              <ul aria-label="Vizo on social media" className="mt-4 flex flex-wrap gap-4 text-sm">
                {vizo.socialProfiles.map((profile) => (
                  <li key={profile.url}>
                    <a href={profile.url} target="_blank" rel="me noopener noreferrer" className="hover:text-white">{profile.name}</a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h2 className="text-sm font-medium text-white">
                  {group.title}
                </h2>

                <ul className="mt-4 space-y-2 text-sm">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>© {year} Vizo. All rights reserved.</p>

          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/cookies" className="hover:text-white">
              Cookies
            </Link>
          </div>

          <p>
            Built by{" "}
            <a
              href="https://asyncafrica.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              AsyncAfrica
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
