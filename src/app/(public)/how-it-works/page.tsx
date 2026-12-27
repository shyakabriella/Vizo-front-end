"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

const steps = [
  {
    number: "01",
    title: "We understand your business",
    description:
      "Vizo collects the important information customers and discovery platforms need to understand your business.",
    items: [
      "Business identity and locations",
      "Opening hours and contact details",
      "Services, products and prices",
      "Images and business information",
    ],
  },
  {
    number: "02",
    title: "We organize your information",
    description:
      "Your information is transformed into a clear business profile that search engines and AI systems can read.",
    items: [
      "Consistent business information",
      "Schema.org structured data",
      "AI-readable business content",
      "Location and service relationships",
    ],
  },
  {
    number: "03",
    title: "We connect your website",
    description:
      "A lightweight script connects Vizo to your existing website without replacing its design or content.",
    items: [
      "Simple one-line installation",
      "Works with your existing website",
      "Automatic information updates",
      "No website redesign required",
    ],
  },
  {
    number: "04",
    title: "We measure your visibility",
    description:
      "Vizo checks your visibility and shows where your business information needs improvement.",
    items: [
      "Visibility score",
      "Website and schema checks",
      "Profile completeness",
      "Clear improvement recommendations",
    ],
  },
];

const channels = [
  {
    title: "SEO",
    description: "Improve discovery through traditional search engines.",
  },
  {
    title: "AI visibility",
    description: "Help AI assistants understand and recommend your business.",
  },
  {
    title: "Local discovery",
    description: "Strengthen Google Maps and local business information.",
  },
  {
    title: "Advertising",
    description: "Use consistent information in digital advertising campaigns.",
  },
  {
    title: "Social media",
    description: "Present your business clearly across social platforms.",
  },
];

const journey = [
  "Business information",
  "Structured profile",
  "Website connection",
  "Visibility insights",
];

const outcomes = [
  "Customers find accurate business information",
  "AI systems understand what your business offers",
  "Your website communicates with discovery platforms",
  "Business information remains consistent",
  "You receive measurable visibility insights",
];

const connectScript =
  '<script src="https://www.api.vizomap.com/connect.js?site_id=YOUR_SITE_ID"></script>';

// fades in once when it first scrolls into view
function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition duration-700 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function HowItWorksPage() {
  const [copied, setCopied] = useState(false);

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(connectScript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: the script is still selectable on screen
    }
  }

  return (
    <main className="overflow-hidden bg-white">
      {/* banner */}
      <section className="bg-[#10104b] pt-24 text-white">
        <div className="mx-auto grid w-full max-w-[1400px] items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.3fr_0.7fr] lg:px-12 lg:py-12">
          <div className="max-w-3xl">
            <h1 className="fade-up text-3xl font-bold leading-tight sm:text-4xl">
              One place to improve how your business is discovered.
            </h1>

            <p
              className="fade-up mt-3 max-w-2xl text-base leading-7 text-slate-200"
              style={{ animationDelay: "150ms" }}
            >
              Vizo organizes your business information, connects your website,
              prepares it for search and AI, and shows you what to improve.
            </p>

            <div
              className="fade-up mt-6 flex flex-col gap-3 sm:flex-row"
              style={{ animationDelay: "250ms" }}
            >
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
              >
                Start improving visibility
              </Link>

              <a
                href="#process"
                className="inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold transition hover:bg-white/10"
              >
                Explore the process
              </a>
            </div>
          </div>

          <ol
            className="fade-up hidden border-l border-white/20 pl-6 text-sm lg:block"
            style={{ animationDelay: "350ms" }}
          >
            {journey.map((item, index) => (
              <li key={item} className="py-2 text-slate-200">
                <span className="mr-3 text-teal-300">{index + 1}</span>
                {item}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* channels */}
      <section className="border-b border-slate-200 bg-white px-5 py-10 sm:px-8 lg:px-12">
        <ul className="mx-auto grid max-w-[1400px] gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {channels.map((channel) => (
            <li key={channel.title}>
              <p className="font-semibold text-slate-950">{channel.title}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {channel.description}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* the four steps */}
      <section
        id="process"
        className="scroll-mt-24 bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
      >
        <div className="mx-auto max-w-[1350px]">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-teal-700">
              The Vizo process
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              From business information to measurable visibility
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Each step prepares your business to be understood accurately by
              customers, search engines, maps and AI platforms.
            </p>
          </Reveal>

          <Reveal className="mt-10 border-t border-slate-300">
            {steps.map((step) => (
              <article
                key={step.number}
                className="grid gap-4 border-b border-slate-300 py-8 lg:grid-cols-[80px_1fr_1fr] lg:gap-8"
              >
                <span className="text-sm font-semibold text-teal-700">
                  {step.number}
                </span>

                <div>
                  <h3 className="text-xl font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </div>

                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {step.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* website connect */}
      <section className="bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <Reveal>
            <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Connect Vizo without rebuilding your website.
            </h2>

            <p className="mt-4 max-w-xl leading-7 text-slate-600">
              Add one lightweight script to your existing website. Vizo can then
              publish and maintain the structured business information modern
              discovery platforms need.
            </p>

            <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-slate-700">
              <li>Keeps your current website and design</li>
              <li>Works across modern websites</li>
              <li>Updates when business information changes</li>
              <li>Designed to load without slowing the website</li>
            </ul>
          </Reveal>

          <Reveal>
            <div className="rounded-xl bg-[#07152b] p-5 text-white sm:p-8">
              <p className="text-sm font-medium text-teal-300">
                Connect script
              </p>

              <div className="mt-4 overflow-x-auto rounded-md bg-black/30 p-4">
                <code className="whitespace-nowrap text-sm leading-7 text-slate-100">
                  {connectScript}
                </code>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-400">
                  Paste before the closing body tag.
                </p>

                <button
                  type="button"
                  onClick={copyScript}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-white px-5 text-sm font-semibold text-[#07152b] transition hover:bg-slate-200"
                >
                  {copied ? "Copied" : "Copy script"}
                </button>
              </div>

              <p className="mt-6 border-t border-white/10 pt-5 text-sm text-slate-300">
                1. Copy the script &nbsp; 2. Add it to your website &nbsp; 3.
                Verify the connection
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* result */}
      <section className="bg-[#10104b] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              A clearer and more discoverable business.
            </h2>

            <p className="mt-4 max-w-xl leading-7 text-white/70">
              Vizo gives your business a reliable visibility foundation before
              you invest more time and money in marketing.
            </p>

            <Link
              href="/register"
              className="mt-8 inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
            >
              Create your business profile
            </Link>
          </Reveal>

          <Reveal>
            <ul className="divide-y divide-white/15 border-y border-white/15">
              {outcomes.map((outcome) => (
                <li key={outcome} className="py-4 text-white/90">
                  {outcome}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
