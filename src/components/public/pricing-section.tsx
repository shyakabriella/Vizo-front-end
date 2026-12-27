"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const plans = [
  {
    name: "Starter",
    description: "For a business building its first trusted online presence.",
    monthlyPrice: 10,
    features: [
      "One business profile",
      "One location",
      "Services and opening hours",
      "Basic visibility audit",
      "Google Business Profile checklist",
      "Basic Google Maps guidance",
    ],
    button: "Choose Starter",
    href: "/register",
    featured: false,
  },
  {
    name: "Visibility",
    description: "For businesses that want to improve search and AI discovery.",
    monthlyPrice: 29,
    features: [
      "Everything in Starter",
      "Up to three locations",
      "Google Business Profile setup",
      "Google Maps optimization",
      "Vizo Website Connect",
      "SEO and GEO recommendations",
      "Schema.org and AI-ready data",
      "Google and social ads setup",
      "Monthly visibility reports",
    ],
    button: "Choose Visibility",
    href: "/register?plan=visibility",
    featured: true,
  },
  {
    name: "Growth",
    description: "For businesses that need complete digital-growth support.",
    monthlyPrice: 79,
    features: [
      "Everything in Visibility",
      "Up to ten locations",
      "Website or landing-page support",
      "Advanced SEO and GEO",
      "Social-media strategy",
      "Google and social ads management",
      "Advertising performance reports",
      "Advanced analytics",
      "Priority support",
    ],
    button: "Choose Growth",
    href: "/register?plan=growth",
    featured: false,
  },
];

const additionalServices = [
  {
    title: "Website development",
    description: "Business websites and landing pages",
  },
  {
    title: "Google presence",
    description: "Business Profile and Maps management",
  },
  {
    title: "Digital advertising",
    description: "Google, Facebook and Instagram ad campaigns",
  },
  {
    title: "Social media",
    description: "Content planning and profile management",
  },
];

const yearlyDiscount = 0.2;

export function PricingSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [yearly, setYearly] = useState(false);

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

  function priceFor(monthlyPrice: number) {
    const price = yearly ? monthlyPrice * (1 - yearlyDiscount) : monthlyPrice;
    return `$${Math.round(price)}`;
  }

  return (
    <section
      ref={sectionRef}
      id="pricing"
      className="overflow-hidden bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1300px]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div
            className={`max-w-3xl transition duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            <p className="text-sm font-semibold text-teal-700">
              Simple pricing
            </p>

            <h2 className="mt-2 text-balance text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Choose the visibility support your business needs.
            </h2>

            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
              Start with a business profile, then add website, Google, AI,
              advertising and social-media services as your business grows.
            </p>
          </div>

          <div
            className={`inline-flex w-fit shrink-0 rounded-md bg-slate-100 p-1 transition delay-150 duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={`rounded px-4 py-2 text-sm font-medium transition ${
                !yearly ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"
              }`}
            >
              Monthly
            </button>

            <button
              type="button"
              onClick={() => setYearly(true)}
              className={`rounded px-4 py-2 text-sm font-medium transition ${
                yearly ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"
              }`}
            >
              Yearly, save 20%
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <article
              key={plan.name}
              className={`flex flex-col rounded-xl border p-6 transition duration-700 ${
                plan.featured
                  ? "border-[#07152b] bg-[#07152b] text-white"
                  : "border-slate-200 bg-white text-slate-950"
              } ${
                visible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-8 opacity-0"
              }`}
              style={{
                transitionDelay: visible ? `${200 + index * 100}ms` : "0ms",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-semibold">{plan.name}</h3>

                {plan.featured && (
                  <span className="rounded bg-teal-400 px-2 py-1 text-xs font-semibold text-slate-950">
                    Recommended
                  </span>
                )}
              </div>

              <p
                className={`mt-2 text-sm leading-6 lg:min-h-12 ${
                  plan.featured ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {plan.description}
              </p>

              <p className="mt-5">
                <span className="text-4xl font-bold">
                  {priceFor(plan.monthlyPrice)}
                </span>
                <span
                  className={`ml-2 text-sm ${
                    plan.featured ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  per month{yearly ? ", billed yearly" : ""}
                </span>
              </p>

              <ul
                className={`mt-5 flex-1 space-y-2 border-t pt-5 ${
                  plan.featured ? "border-white/15" : "border-slate-200"
                }`}
              >
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className={`flex items-start gap-2 text-sm ${
                      plan.featured ? "text-slate-200" : "text-slate-700"
                    }`}
                  >
                    <Check
                      className={`mt-0.5 size-4 shrink-0 ${
                        plan.featured ? "text-teal-300" : "text-teal-700"
                      }`}
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`mt-6 inline-flex h-11 items-center justify-center rounded-md text-sm font-semibold transition ${
                  plan.featured
                    ? "bg-teal-400 text-slate-950 hover:bg-teal-300"
                    : "bg-slate-950 text-white hover:bg-teal-500 hover:text-slate-950"
                }`}
              >
                {plan.button}
              </Link>
            </article>
          ))}
        </div>

        <div
          className={`mt-10 border-t border-slate-200 pt-8 transition delay-500 duration-700 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <p className="text-sm font-semibold text-slate-950">
            Add-on services
          </p>

          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {additionalServices.map((service) => (
              <div key={service.title}>
                <p className="text-sm font-medium text-slate-950">
                  {service.title}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {service.description}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm text-slate-600">
            Custom services are quoted based on your business requirements.{" "}
            <Link
              href="/contact"
              className="font-medium text-teal-800 underline underline-offset-4"
            >
              Request custom pricing
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
