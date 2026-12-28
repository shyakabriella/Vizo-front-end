"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { domainsEnabled, domainSearchPath } from "@/features/vizo-domains/shared/purchase";

const audiences = [
  ...(domainsEnabled
    ? [
        { title: "Individuals", text: "Register a name for a portfolio, a family or a personal project." },
        { title: "Domain customers", text: "Buy and manage only a domain. Nothing else is required." },
        { title: "Developers", text: "Manage DNS records and use a domain with any hosting company." },
      ]
    : []),
  { title: "Entrepreneurs", text: "Give a new idea its own website and business profile." },
  { title: "Startups", text: "Start with one website and add services as you grow." },
  { title: "Organizations", text: "Keep contacts, locations and services accurate for the public." },
  { title: "Existing Vizo businesses", text: "Connect your own domain to your Vizo website." },
];

const businessTypes = [
  {
    title: "Retail and supermarkets",
    description:
      "Make products, locations, opening hours and contact details easier to discover.",
    image: "/business-types/retail.jpg",
    href: "/solutions/retail",
  },
  {
    title: "Hotels and accommodation",
    description:
      "Publish rooms, amenities, locations and guest information for modern discovery platforms.",
    image: "/business-types/hospitality.jpg",
    href: "/solutions/hotels",
  },
  {
    title: "Salons and beauty",
    description:
      "Show your treatments, prices, booking information and business hours.",
    image: "/business-types/beauty.jpg",
    href: "/solutions/salons",
  },
  {
    title: "Food and delivery",
    description:
      "Help customers find your menu, delivery areas, operating hours and ordering options.",
    image: "/business-types/delivery.jpg",
    href: "/solutions/restaurants",
  },
  {
    title: "Professional services",
    description:
      "Present expertise, services, service areas and trusted business information.",
    image: "/business-types/professional.jpg",
    href: "/contact",
  },
  {
    title: "Local businesses",
    description:
      "Give nearby customers accurate information about what you sell and where to find you.",
    image: "/business-types/local-business.jpg",
    href: "/contact",
  },
];

export function BusinessTypes() {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="overflow-hidden bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px]">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
          <div
            className={`transition duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            <p className="text-sm font-semibold text-teal-700">
              Built for people and businesses
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Who can use Vizo?
            </h2>
          </div>

          <p
            className={`max-w-xl text-base leading-7 text-slate-600 transition delay-150 duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            Vizo is for anyone building an online presence, and for businesses
            that want customers to find accurate information wherever they
            search.
            {domainsEnabled
              ? " You can buy a domain without listing a business on Vizo."
              : ""}
          </p>
        </div>

        <ul className="mt-10 grid gap-x-8 gap-y-6 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {audiences.map((audience) => (
            <li key={audience.title}>
              <h3 className="font-semibold text-slate-950">{audience.title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {audience.text}
              </p>
            </li>
          ))}
          {domainsEnabled ? (
            <li>
              <Link
                href={domainSearchPath}
                className="font-semibold text-teal-700 underline underline-offset-4"
              >
                Buy a domain without a business
              </Link>
            </li>
          ) : null}
        </ul>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {businessTypes.map((business, index) => (
            <Link
              key={business.title}
              href={business.href}
              className={`group relative block h-[320px] overflow-hidden rounded-xl bg-slate-950 transition duration-700 ${
                visible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-8 opacity-0"
              }`}
              style={{
                transitionDelay: visible ? `${150 + index * 90}ms` : "0ms",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={business.image}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="text-xl font-semibold text-white">
                  {business.title}
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-200">
                  {business.description}
                </p>
                <span className="mt-3 inline-block text-sm font-medium text-teal-300 underline-offset-4 group-hover:underline">
                  Learn more
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div
          className={`mt-10 flex flex-col gap-4 border-t border-slate-200 pt-8 transition delay-700 duration-700 sm:flex-row sm:items-center sm:justify-between ${
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <div>
            <p className="text-lg font-semibold text-slate-950">
              Don&apos;t see your business type?
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Vizo works for any business with locations, services, products or
              customers.
            </p>
          </div>

          <Link
            href="/contact"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-md bg-slate-950 px-6 text-sm font-semibold text-white transition hover:bg-teal-500 hover:text-slate-950"
          >
            Talk to Vizo
          </Link>
        </div>
      </div>
    </section>
  );
}
