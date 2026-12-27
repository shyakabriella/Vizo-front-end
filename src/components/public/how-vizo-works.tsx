"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const steps = [
  {
    number: "01",
    title: "Build your business source",
    description:
      "Add your locations, contact details, opening hours, services, products and other important business information.",
  },
  {
    number: "02",
    title: "Connect your website",
    description:
      "Install the Vizo Connect script without rebuilding or replacing your current business website.",
  },
  {
    number: "03",
    title: "Publish, measure and improve",
    description:
      "Vizo publishes structured information, monitors visibility and shows you what should be improved.",
  },
];

const connectionStatus = [
  { label: "Profile", value: "Complete" },
  { label: "Website", value: "Connected" },
  { label: "Publishing", value: "Active" },
];

export function HowVizoWorks() {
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
      { threshold: 0.15 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="overflow-hidden bg-[#f5f7fa] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <div
          className={`transition duration-700 ${
            visible ? "translate-x-0 opacity-100" : "-translate-x-8 opacity-0"
          }`}
        >
          <p className="text-sm font-semibold text-teal-700">How Vizo works</p>

          <h2 className="mt-2 max-w-xl text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            Turn your business information into visibility.
          </h2>

          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
            Vizo gives your business one reliable source of information, then
            helps digital platforms use that information correctly.
          </p>

          <ol className="mt-8 max-w-xl border-t border-slate-200">
            {steps.map((step, index) => (
              <li
                key={step.number}
                className={`flex gap-5 border-b border-slate-200 py-5 transition duration-500 hover:bg-white ${
                  visible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-4 opacity-0"
                }`}
                style={{
                  transitionDelay: visible ? `${150 + index * 120}ms` : "0ms",
                }}
              >
                <span className="w-8 shrink-0 pl-1 text-sm font-semibold text-teal-700">
                  {step.number}
                </span>

                <div>
                  <h3 className="text-lg font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <Link
            href="/how-it-works"
            className="mt-8 inline-flex h-12 items-center justify-center rounded-md bg-slate-950 px-7 text-sm font-semibold text-white transition hover:bg-teal-500 hover:text-slate-950"
          >
            Explore the complete process
          </Link>
        </div>

        <div
          className={`transition delay-200 duration-700 ${
            visible ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
          }`}
        >
          <div className="relative min-h-[460px] overflow-hidden rounded-xl bg-slate-900 sm:min-h-[560px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/vizo-process.png"
              alt="Business owner managing business visibility with Vizo"
              className="absolute inset-0 size-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

            <div className="absolute left-4 top-4 rounded-lg bg-white p-4 shadow-md">
              <p className="text-xs text-slate-500">Information quality</p>
              <div className="mt-1 flex items-end gap-2">
                <p className="text-3xl font-bold text-slate-950">94%</p>
                <span className="mb-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  Excellent
                </span>
              </div>
            </div>

            <div className="absolute right-4 top-4 hidden rounded-lg bg-white px-4 py-3 shadow-md md:block">
              <div className="flex items-center gap-3">
                <span className="size-2.5 animate-pulse rounded-full bg-teal-500" />
                <div>
                  <p className="text-xs text-slate-500">Vizo status</p>
                  <p className="text-sm font-semibold text-slate-950">
                    Publishing updates
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute inset-x-4 bottom-4 rounded-lg bg-slate-950/90 p-5 text-white sm:inset-x-6 sm:bottom-6">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-md bg-teal-400 text-slate-950">
                  <Check className="size-5" strokeWidth={3} />
                </span>

                <div>
                  <p className="text-xs font-medium text-teal-300">
                    Business connection
                  </p>
                  <p className="text-lg font-semibold">
                    Website successfully connected
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                {connectionStatus.map((item) => (
                  <div key={item.label} className="rounded-md bg-white/10 p-3">
                    <p className="text-[11px] text-slate-400">{item.label}</p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
