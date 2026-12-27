"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

const solutions = [
  {
    id: "ai-visibility",
    title: "AI visibility",
    description:
      "Prepare accurate information that helps AI assistants understand what your business does, where it operates and what it offers.",
    benefits: [
      "AI-readable business information",
      "Clear services and offerings",
      "Consistent location information",
    ],
  },
  {
    id: "business-profile",
    title: "Business profile",
    description:
      "Manage important information about your business from one central profile instead of updating disconnected platforms manually.",
    benefits: [
      "Business identity and contacts",
      "Locations and opening hours",
      "Services, prices and descriptions",
    ],
  },
  {
    id: "structured-data",
    title: "Structured data",
    description:
      "Publish machine-readable information that allows search engines and other discovery platforms to interpret your website.",
    benefits: [
      "Schema.org business data",
      "Service and location relationships",
      "Machine-readable website content",
    ],
  },
  {
    id: "analytics",
    title: "Visibility analytics",
    description:
      "Monitor business information, technical installation and content quality through understandable visibility measurements.",
    benefits: [
      "Visibility score",
      "Profile completeness",
      "Prioritized recommendations",
    ],
  },
];

const connectionFeatures = [
  {
    title: "Lightweight",
    description:
      "Designed to connect without replacing or slowing down your existing website.",
  },
  {
    title: "Automatically updated",
    description:
      "Approved business information can update when you change it inside Vizo.",
  },
  {
    title: "Controlled",
    description:
      "Only information belonging to the connected business profile is published.",
  },
  {
    title: "Platform ready",
    description:
      "Information is prepared for websites, search engines and AI discovery.",
  },
];

const publishedInformation = [
  { label: "Business identity", value: "Name, description and business type" },
  { label: "Locations", value: "Address, coordinates and service areas" },
  { label: "Opening hours", value: "Regular, special and holiday hours" },
  { label: "Services", value: "Offerings, descriptions and prices" },
];

const installationSteps = [
  {
    number: "01",
    title: "Create your business profile",
    description:
      "Add and verify the essential information customers need about your business.",
  },
  {
    number: "02",
    title: "Receive your Site ID",
    description:
      "Vizo creates a unique identifier that connects the correct business to its website.",
  },
  {
    number: "03",
    title: "Install one script",
    description:
      "Add the Website Connect script before the closing body tag on your website.",
  },
  {
    number: "04",
    title: "Verify the connection",
    description:
      "Vizo confirms the installation and begins monitoring your website connection.",
  },
];

const connectScript =
  '<script src="https://www.api.vizomap.com/connect.js?site_id=YOUR_SITE_ID"></script>';

// fades its children in the first time they scroll into view
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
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
      style={{ transitionDelay: visible ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}

export default function SolutionsPage() {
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

        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12 lg:py-12">
          <div className="max-w-3xl">
            <h1 className="fade-up text-3xl font-bold leading-tight sm:text-4xl">
              Build a stronger visibility foundation for your business.
            </h1>

            <p
              className="fade-up mt-3 max-w-2xl text-base leading-7 text-slate-100"
              style={{ animationDelay: "150ms" }}
            >
              Organize business information, connect your website and prepare
              your business for search engines, maps and AI discovery.
            </p>

            <div
              className="fade-up mt-6 flex flex-col gap-3 sm:flex-row"
              style={{ animationDelay: "250ms" }}
            >
              <a
                href="#website-connect"
                className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
              >
                Explore Website Connect
              </a>

              <Link
                href="/audit"
                className="inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold transition hover:bg-white/10"
              >
                Check visibility
              </Link>
            </div>

            <ul
              className="fade-up mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300"
              style={{ animationDelay: "350ms" }}
            >
              {solutions.map((solution) => (
                <li key={solution.id}>
                  <a
                    href={`#${solution.id}`}
                    className="underline-offset-4 hover:text-white hover:underline"
                  >
                    {solution.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* the four tools */}
      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1350px]">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-teal-700">
              Visibility tools
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Everything starts with accurate information
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Vizo helps your business create, publish and maintain the
              information used by modern discovery platforms.
            </p>
          </Reveal>

          <div className="mt-10 border-t border-slate-200">
            {solutions.map((solution, index) => (
              <Reveal key={solution.id} delay={index * 80}>
                <article
                  id={solution.id}
                  className="grid scroll-mt-28 gap-4 border-b border-slate-200 py-8 transition hover:bg-slate-50 lg:grid-cols-[80px_1fr_1fr] lg:gap-8"
                >
                  <span className="text-sm font-semibold text-teal-700">
                    0{index + 1}
                  </span>

                  <div>
                    <h3 className="text-xl font-semibold text-slate-950">
                      {solution.title}
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                      {solution.description}
                    </p>
                  </div>

                  <ul className="space-y-2 text-sm text-slate-700">
                    {solution.benefits.map((benefit) => (
                      <li key={benefit} className="border-l-2 border-teal-500 pl-3">
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* website connect */}
      <section
        id="website-connect"
        className="scroll-mt-20 bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
      >
        <div className="mx-auto max-w-[1350px]">
          <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <Reveal>
              <p className="text-sm font-semibold text-teal-700">
                Website Connect
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
                Connect Vizo without replacing your website.
              </h2>

              <p className="mt-4 max-w-xl leading-7 text-slate-600">
                Website Connect is a lightweight script that connects your
                existing website to the verified business information managed
                inside Vizo.
              </p>
              <p className="mt-3 max-w-xl leading-7 text-slate-600">
                Your website keeps its current design. Vizo adds the technical
                visibility layer needed by search engines and AI systems.
              </p>

              <ul className="mt-6 space-y-2 text-sm font-medium text-slate-800">
                <li className="border-l-2 border-teal-500 pl-3">
                  Works with an existing website
                </li>
                <li className="border-l-2 border-teal-500 pl-3">
                  Requires only one script
                </li>
                <li className="border-l-2 border-teal-500 pl-3">
                  No redesign or platform migration
                </li>
                <li className="border-l-2 border-teal-500 pl-3">
                  Managed through your Vizo dashboard
                </li>
              </ul>
            </Reveal>

            <Reveal delay={150}>
              <div className="rounded-xl bg-[#07152b] p-5 text-white sm:p-8">
                <p className="text-sm font-medium text-teal-300">
                  Add before &lt;/body&gt;
                </p>

                <div className="mt-4 overflow-x-auto rounded-md bg-black/30 p-4">
                  <code className="whitespace-nowrap text-sm leading-7 text-slate-100">
                    {connectScript}
                  </code>
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-400">
                    Replace YOUR_SITE_ID with your Vizo Site ID.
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
                  <span className="font-semibold text-white">
                    You stay in control.
                  </span>{" "}
                  Removing the script disconnects Website Connect without
                  removing or changing the website itself.
                </p>
              </div>
            </Reveal>
          </div>

          <ul className="mt-12 grid gap-8 border-t border-slate-300 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {connectionFeatures.map((feature, index) => (
              <li key={feature.title}>
                <Reveal delay={index * 80}>
                  <h3 className="font-semibold text-slate-950">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {feature.description}
                  </p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* published information */}
      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 p-5 sm:p-6">
                <div>
                  <p className="text-sm font-medium text-teal-700">
                    Connected profile
                  </p>
                  <h3 className="mt-1 text-2xl font-semibold text-slate-950">
                    Aspecto Spa
                  </h3>
                </div>

                <p className="text-sm font-medium text-emerald-700">
                  Connected
                </p>
              </div>

              <dl className="divide-y divide-slate-200">
                {publishedInformation.map((item) => (
                  <div key={item.label} className="px-5 py-4 sm:px-6">
                    <dt className="text-sm font-semibold text-slate-950">
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-sm text-slate-500">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>

          <Reveal delay={150}>
            <p className="text-sm font-semibold text-teal-700">
              Published information
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Help discovery platforms understand the complete business.
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-slate-600">
              Website Connect creates a relationship between your website and
              the verified information stored in your Vizo business profile.
            </p>

            <div className="mt-6 border-l-2 border-teal-500 pl-4">
              <h3 className="font-semibold text-slate-950">
                Connection monitoring
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Vizo can check whether the installation remains available and
                report connection problems through your dashboard.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* installation steps */}
      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1350px]">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-teal-700">
              Installation process
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Connect the website in four steps
            </h2>
          </Reveal>

          <ol className="mt-10 grid gap-8 border-t border-slate-300 pt-8 md:grid-cols-2 lg:grid-cols-4">
            {installationSteps.map((step, index) => (
              <li key={step.number}>
                <Reveal delay={index * 100}>
                  <span className="text-sm font-semibold text-teal-700">
                    {step.number}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* closing call to action */}
      <section className="bg-[#10104b] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-20">
        <Reveal className="mx-auto flex max-w-[1250px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              Give your website a stronger visibility layer.
            </h2>
            <p className="mt-3 leading-7 text-white/70">
              Create your business profile, receive a Site ID and connect your
              website using one script.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register?intent=website-connect"
              className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
            >
              Get Website Connect
            </Link>

            <Link
              href="/how-it-works"
              className="inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold transition hover:bg-white/10"
            >
              How it works
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
