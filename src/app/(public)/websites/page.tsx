import {
  CalendarCheck,
  Globe2,
  LayoutTemplate,
  PackageSearch,
  SearchCheck,
  ShoppingBag,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { domainsEnabled, domainSearchPath } from "@/features/vizo-domains/shared/purchase";

const url = "https://www.vizomap.com/websites";
const title = "Business websites with Vizo Sites";
const description =
  "Create a business website from your Vizo profile, with designs for your type of business, your own domain and search-ready information.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title: `${title} | Vizo`, description, url, siteName: "Vizo", type: "website" },
};

const features = [
  {
    id: "website-creation",
    icon: LayoutTemplate,
    title: "Website creation",
    text: "Vizo prepares a website from your business profile. Choose a design, then change its pages, navigation, photos and colours. Check a preview before you ask for it to be published.",
  },
  {
    id: "products-and-services",
    icon: PackageSearch,
    title: "Products and services",
    text: "Show the services, menu items, rooms or products you already manage in Vizo, with descriptions and prices.",
  },
  {
    id: "online-orders",
    icon: ShoppingBag,
    title: "Online orders with Vizo Commerce",
    text: "Supported businesses, such as restaurants, can take orders from their website. Ordering is switched on for each business after its website is approved. Vizo does not collect the payment online; the business arranges it with the customer.",
  },
  {
    id: "bookings",
    icon: CalendarCheck,
    title: "Bookings",
    text: "Set your booking details and manage bookings in Vizo. Online booking on public websites is not open to every business yet. Contact us to ask about yours.",
  },
  {
    id: "custom-domain",
    icon: Globe2,
    title: "Your own domain",
    text: "Every published website has a vizomap.com address. You can also connect a domain you own. Vizo checks ownership, DNS and the security certificate before it shows the domain as connected.",
  },
  {
    id: "search-and-ai",
    icon: SearchCheck,
    title: "Search and AI visibility",
    text: "Published websites include structured business data, a sitemap and page descriptions, so search engines and AI assistants can understand them.",
  },
];

const templates = [
  "Restaurants and cafes",
  "Hotels and accommodation",
  "Salons and beauty",
  "Retail stores",
  "Clinics and healthcare",
  "Schools and education",
  "Real estate",
  "Travel agencies",
  "Professional services",
  "General business",
];

const steps = [
  { title: "Create your account", text: "Register and add your business name and type." },
  { title: "Add your information", text: "Add services, opening hours, contacts and photos." },
  { title: "Choose a design", text: "Preview your website and adjust pages and colours." },
  { title: "Ask to publish", text: "Vizo reviews the website before it goes live." },
];

const primary =
  "inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300";
const secondary =
  "inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold text-white transition hover:bg-white/10";

export default function WebsitesPage() {
  return (
    <main className="overflow-hidden bg-white">
      <section className="bg-[#07152b] px-5 pb-20 pt-36 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1400px]">
          <p className="text-sm font-semibold text-teal-300">Vizo Sites</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Your business deserves its own website.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">
            Create a professional website from the information you manage in
            Vizo, and keep it accurate from one place.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className={primary}>
              Create your website
            </Link>
            <Link href="/contact" className={secondary}>
              Talk to Vizo
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="site-features" className="px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-[1400px]">
          <h2 id="site-features" className="text-3xl font-bold text-slate-950">
            What you can do with Vizo Sites
          </h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ id, icon: Icon, title: heading, text }) => (
              <li key={id} id={id} className="scroll-mt-6 rounded-xl border border-slate-200 p-6">
                <Icon aria-hidden className="size-6 text-teal-600" />
                <h3 className="mt-4 text-lg font-semibold text-slate-950">{heading}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="site-designs" className="bg-[#f5f7fa] px-5 py-16 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1400px]">
          <h2 id="site-designs" className="text-3xl font-bold text-slate-950">
            Designs for your type of business
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Vizo suggests a design that fits what you do. You can use the
            general design for any business.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {templates.map((name) => (
              <li key={name} className="rounded-lg border border-slate-200 bg-white px-4 py-4 text-sm font-semibold text-slate-800">
                {name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="site-steps" className="px-5 py-16 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1400px]">
          <h2 id="site-steps" className="text-3xl font-bold text-slate-950">
            How to get your website
          </h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t-2 border-teal-500 pt-4">
                <span className="text-sm font-semibold text-teal-700">0{index + 1}</span>
                <h3 className="mt-1 text-lg font-semibold text-slate-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[#07152b] px-5 py-14 text-white sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-2xl font-bold">Already have a website?</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200">
              Keep it. Website Connect publishes your Vizo business information
              on your current website with one script.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/solutions#website-connect" className={primary}>
              See Website Connect
            </Link>
            {domainsEnabled ? (
              <Link href={domainSearchPath} className={secondary}>
                Find a domain
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
