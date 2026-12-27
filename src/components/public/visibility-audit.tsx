"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const auditMetrics = [
  {
    label: "Business profile",
    description: "Locations, contact details and opening hours",
    score: 94,
  },
  {
    label: "Website reachability",
    description: "Website access, security and page availability",
    score: 88,
  },
  {
    label: "Structured data",
    description: "Business information understood by search platforms",
    score: 72,
  },
  {
    label: "Content quality",
    description: "Clear services, products and customer information",
    score: 81,
  },
  {
    label: "AI readiness",
    description: "Information available to AI discovery platforms",
    score: 68,
  },
];

const benefits = [
  "Find missing or incorrect information",
  "Identify website and structured-data problems",
  "Receive clear recommendations in order of priority",
];

const attentionLimit = 75;
const needsWork = auditMetrics.filter((m) => m.score < attentionLimit);

export function VisibilityAudit() {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        setVisible(true);
        observer.disconnect();

        const target = 81;
        const duration = 1200;
        const start = performance.now();

        function tick(now: number) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setScore(Math.round(target * eased));
          if (progress < 1) window.requestAnimationFrame(tick);
        }

        window.requestAnimationFrame(tick);
      },
      { threshold: 0.15 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="audit"
      className="overflow-hidden bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div
          className={`transition duration-700 ${
            visible ? "translate-x-0 opacity-100" : "-translate-x-8 opacity-0"
          }`}
        >
          <p className="text-sm font-semibold text-teal-700">
            Business visibility audit
          </p>

          <h2 className="mt-2 max-w-xl text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            Know what is helping or limiting your visibility.
          </h2>

          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
            Vizo checks the information and technical signals that search
            engines, customers and AI platforms use when discovering your
            business.
          </p>

          <ul className="mt-6 space-y-3">
            {benefits.map((item, index) => (
              <li
                key={item}
                className={`border-l-2 border-teal-500 pl-3 text-sm font-medium text-slate-800 transition duration-500 ${
                  visible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-4 opacity-0"
                }`}
                style={{
                  transitionDelay: visible ? `${250 + index * 100}ms` : "0ms",
                }}
              >
                {item}
              </li>
            ))}
          </ul>

          <Link
            href="/audit"
            className="mt-8 inline-flex h-12 items-center justify-center rounded-md bg-slate-950 px-7 text-sm font-semibold text-white transition hover:bg-teal-500 hover:text-slate-950"
          >
            Audit your business
          </Link>
        </div>

        <div
          className={`transition delay-200 duration-700 ${
            visible ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
          }`}
        >
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-6 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <p className="text-sm font-medium text-teal-700">
                  Example audit
                </p>
                <h3 className="mt-1 text-xl font-semibold text-slate-950 sm:text-2xl">
                  Aspecto Spa Salon
                </h3>
                <p className="mt-1 text-sm text-slate-500">Kigali, Rwanda</p>
              </div>

              <div className="flex items-center gap-4">
                <ScoreCircle score={score} />
                <div>
                  <p className="text-xs text-slate-500">Overall score</p>
                  <p className="mt-1 text-lg font-semibold text-slate-950">
                    Good visibility
                  </p>
                </div>
              </div>
            </div>

            <ul className="space-y-5 p-5 sm:p-6">
              {auditMetrics.map((metric, index) => (
                <li
                  key={metric.label}
                  className={`transition duration-500 ${
                    visible
                      ? "translate-y-0 opacity-100"
                      : "translate-y-4 opacity-0"
                  }`}
                  style={{
                    transitionDelay: visible ? `${350 + index * 100}ms` : "0ms",
                  }}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-sm font-semibold text-slate-900">
                      {metric.label}
                    </p>
                    <p className="text-sm font-semibold text-slate-950">
                      {metric.score}%
                    </p>
                  </div>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {metric.description}
                  </p>

                  <div className="mt-2 h-1.5 overflow-hidden rounded bg-slate-100">
                    <div
                      className={`h-full rounded transition-all duration-1000 ${
                        metric.score < attentionLimit
                          ? "bg-amber-500"
                          : "bg-teal-500"
                      }`}
                      style={{
                        width: visible ? `${metric.score}%` : "0%",
                        transitionDelay: visible
                          ? `${450 + index * 100}ms`
                          : "0ms",
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <p className="text-sm font-semibold text-slate-950">
                  {needsWork.length} improvements recommended
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {needsWork.map((m) => m.label).join(" and ")} need attention
                  first.
                </p>
              </div>

              <p className="text-sm font-medium text-amber-700">
                Action required
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ScoreCircle({ score }: { score: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 100 100" className="-rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#14b8a6"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>

      <span className="absolute inset-0 grid place-items-center text-xl font-bold text-slate-950">
        {score}
      </span>
    </div>
  );
}
