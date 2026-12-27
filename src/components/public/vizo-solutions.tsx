"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const solutions = [
  {
    number: "01",
    name: "SEO",
    title: "Search engine optimization",
    description:
      "Improve how your website appears when customers search for businesses, services and products.",
  },
  {
    number: "02",
    name: "GEO",
    title: "Generative engine optimization",
    description:
      "Prepare your business information for AI-powered search and answer engines.",
  },
  {
    number: "03",
    name: "AI visibility",
    title: "AI business visibility",
    description:
      "Help AI assistants understand what your business offers, where it operates and how customers can reach it.",
  },
  {
    number: "04",
    name: "Digital ads",
    title: "Digital advertising",
    description:
      "Reach people who are actively searching for the services and products your business provides.",
  },
  {
    number: "05",
    name: "Social media",
    title: "Social media visibility",
    description:
      "Keep your business information and message consistent across the social platforms your customers use.",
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
              More ways for customers to discover your business.
            </h2>
          </div>

          <p
            className={`max-w-xl text-base leading-7 text-slate-300 transition delay-150 duration-700 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            Customers don&apos;t find a business through one channel. Vizo
            covers search, AI assistants, ads and social media together, so your
            details match everywhere.
          </p>
        </div>

        <ul className="mt-10 border-t border-white/15">
          {solutions.map((solution, index) => (
            <li
              key={solution.number}
              className={`grid gap-2 border-b border-white/15 px-2 py-6 transition duration-500 hover:bg-white/5 lg:grid-cols-[80px_1fr_1.2fr] lg:items-baseline lg:gap-8 ${
                visible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-6 opacity-0"
              }`}
              style={{
                transitionDelay: visible ? `${200 + index * 100}ms` : "0ms",
              }}
            >
              <span className="text-sm font-semibold text-teal-300">
                {solution.number}
              </span>

              <div>
                <h3 className="text-xl font-semibold">{solution.name}</h3>
                <p className="mt-0.5 text-sm text-slate-400">
                  {solution.title}
                </p>
              </div>

              <p className="max-w-xl text-sm leading-6 text-slate-300">
                {solution.description}
              </p>
            </li>
          ))}
        </ul>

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
