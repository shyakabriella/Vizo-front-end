"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { domainsEnabled, domainSearchPath } from "@/features/vizo-domains/shared/purchase";

const groups = [
  {
    title: "Online presence",
    items: [
      ...(domainsEnabled
        ? [
            {
              name: "Vizo Domains",
              href: domainSearchPath,
              description:
                "Search, register and manage a domain name. You do not need a business on Vizo.",
            },
          ]
        : []),
      {
        name: "Vizo Sites",
        href: "/websites",
        description:
          "Create a business website from the information you already manage in Vizo.",
      },
      {
        name: "Business profiles",
        href: "/solutions#business-profile",
        description:
          "Manage your business information, locations, contacts and opening hours in one place.",
      },
    ],
  },
  {
    title: "Visibility and growth",
    items: [
      {
        name: "SEO",
        href: "/solutions#structured-data",
        description:
          "Improve how your website appears when customers search for businesses, services and products.",
      },
      {
        name: "GEO",
        href: "/solutions#ai-visibility",
        description:
          "Prepare your business information for AI-powered search and answer engines.",
      },
      {
        name: "AI visibility",
        href: "/solutions#ai-visibility",
        description:
          "Help AI assistants understand what your business offers, where it operates and how customers can reach it.",
      },
      {
        name: "Digital advertising",
        href: "/contact",
        description:
          "Reach people who are actively searching for the services and products your business provides.",
      },
      {
        name: "Social media",
        href: "/contact",
        description:
          "Keep your business information and message consistent across the social platforms your customers use.",
      },
    ],
  },
  {
    title: "Customer engagement",
    items: [
      {
        name: "Products and services",
        href: "/websites#products-and-services",
        description:
          "Publish what you sell, with descriptions and prices customers can trust.",
      },
      {
        name: "Orders with Vizo Commerce",
        href: "/websites#online-orders",
        description:
          "Take online orders on your Vizo website, for supported businesses such as restaurants.",
      },
      {
        name: "Bookings",
        href: "/websites#bookings",
        description:
          "Manage bookings in Vizo. Ask us about online booking for your business.",
      },
      {
        name: "Business analytics",
        href: "/solutions#analytics",
        description:
          "See your visibility score, what customers do and what to improve next.",
      },
    ],
  },
];

export function VizoSolutions() {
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
      { threshold: 0.1 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="solutions"
      className="relative isolate overflow-hidden bg-[#07152b] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-20"
    >
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 -z-20 size-full object-cover opacity-20"
      >
        <source src="/viz-clean-background.mp4" type="video/mp4" />
      </video>

      <div className="absolute inset-0 -z-10 bg-[#07152b]/80" />

      <div className="mx-auto max-w-[1400px]">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
          <div
            className={`transition duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            <p className="text-sm font-semibold text-teal-300">
              Vizo solutions
            </p>
            <h2 className="mt-2 max-w-xl text-3xl font-bold leading-tight sm:text-4xl">
              Everything your online presence needs, connected.
            </h2>
          </div>

          <p
            className={`max-w-xl text-base leading-7 text-slate-300 transition delay-150 duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            Customers don&apos;t find a business through one channel. Vizo
            brings your website, search, AI assistants, ads and social media
            together, so your details match everywhere.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-3">
          {groups.map((group, index) => (
            <div
              key={group.title}
              className={`transition duration-500 ${
                visible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-6 opacity-0"
              }`}
              style={{
                transitionDelay: visible ? `${200 + index * 100}ms` : "0ms",
              }}
            >
              <h3 className="text-sm font-semibold text-teal-300">
                {group.title}
              </h3>
              <ul className="mt-4 border-t border-white/15">
                {group.items.map((item) => (
                  <li key={item.name} className="border-b border-white/15">
                    <Link
                      href={item.href}
                      className="block px-2 py-5 transition hover:bg-white/5"
                    >
                      <span className="block text-xl font-semibold">
                        {item.name}
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-slate-300">
                        {item.description}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div
          className={`mt-10 flex flex-col gap-4 transition delay-700 duration-700 sm:flex-row sm:items-center sm:justify-between ${
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <div>
            <p className="text-xl font-semibold">
              Not sure which solution your business needs?
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Start with a visibility audit and find the areas that need
              attention first.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-slate-950 transition hover:bg-teal-300"
          >
            Audit your business
          </Link>
        </div>
      </div>
    </section>
  );
}
