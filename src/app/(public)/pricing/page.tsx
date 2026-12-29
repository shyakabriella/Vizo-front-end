import Link from "next/link";

import { PricingSection } from "@/components/public/pricing-section";

import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata("/pricing");

const includedServices = [
  {
    title: "Search visibility",
    description:
      "Improve how customers discover your business through search engines.",
  },
  {
    title: "AI visibility",
    description:
      "Prepare your business information for AI assistants and AI search.",
  },
  {
    title: "Website support",
    description:
      "Connect your current website or receive help creating a new website.",
  },
  {
    title: "Google Business Profile",
    description:
      "Improve your Google business information and local Maps visibility.",
  },
  {
    title: "Digital advertising",
    description:
      "Reach more potential customers through managed online advertising.",
  },
  {
    title: "Social media visibility",
    description:
      "Present your business consistently across important social platforms.",
  },
];

const planGuidance = [
  {
    label: "Starting online",
    title: "Starter",
    description:
      "For a small business that needs a professional profile and a foundation for online visibility.",
  },
  {
    label: "Improving discovery",
    title: "Visibility",
    description:
      "For a business that wants better search, AI and Google Maps discovery. Most customers start here.",
    recommended: true,
  },
  {
    label: "Growing business",
    title: "Growth",
    description:
      "For a business that wants stronger search, AI, social media and local visibility with ongoing support.",
  },
  {
    label: "Advanced requirements",
    title: "Custom",
    description:
      "For businesses needing a website, advertising management, integrations or multiple locations. Contact us for a quote.",
  },
];

const frequentlyAskedQuestions = [
  {
    question: "Can I start with the Starter plan?",
    answer:
      "Yes. The Starter plan costs $10 and gives your business a foundation for online and AI visibility. You can upgrade when your business needs more services.",
  },
  {
    question: "Is advertising included in every plan?",
    answer:
      "Advertising setup and management depend on the selected plan. The money paid directly to advertising platforms is normally separate from the Vizo service fee.",
  },
  {
    question: "Can Vizo create a website for my business?",
    answer:
      "Yes. Website design and development can be added to your plan. Vizo can also connect to an existing website without replacing it.",
  },
  {
    question: "Can you improve my Google Business Profile?",
    answer:
      "Yes. Vizo can help organize your business information, location, opening hours, services and other details used by Google Business Profile and Google Maps.",
  },
  {
    question: "Do I need technical experience?",
    answer:
      "No. Vizo is designed for business owners. We guide you through setup and provide technical support when a website connection is required.",
  },
  {
    question: "Can I cancel or change my plan?",
    answer:
      "Yes. You can request a plan change when your business requirements change. Any active advertising or custom development work will be handled according to its agreement.",
  },
];

const focusPoints = [
  "Accurate business information",
  "Better search and AI visibility",
  "Clear visibility recommendations",
  "Support from the Vizo team",
];

export default function PricingPage() {
  return (
    <main className="overflow-hidden bg-white">
      <PageJsonLd path="/pricing" />
      {/* banner */}
      <section className="bg-[#10104b] pt-24 text-white">
        <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.3fr_0.7fr] lg:px-12 lg:py-12">
          <div className="max-w-3xl">
            <h1 className="fade-up text-3xl font-bold leading-tight sm:text-4xl">
              Invest in making your business easier to find.
            </h1>

            <p
              className="fade-up mt-3 max-w-2xl text-base leading-7 text-slate-200"
              style={{ animationDelay: "150ms" }}
            >
              Start with the visibility services your business needs today and
              add more support as it grows.
            </p>

            <div
              className="fade-up mt-6 flex flex-col gap-3 sm:flex-row"
              style={{ animationDelay: "250ms" }}
            >
              <a
                href="#plans"
                className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
              >
                View plans
              </a>

              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold transition hover:bg-white/10"
              >
                Discuss your needs
              </Link>
            </div>
          </div>

          <div
            className="fade-up hidden border-l border-white/20 pl-6 lg:block"
            style={{ animationDelay: "350ms" }}
          >
            <p className="text-sm text-slate-300">Every Vizo plan includes</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-100">
              {focusPoints.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div id="plans" className="scroll-mt-20">
        <PricingSection />
      </div>

      {/* available services */}
      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1350px]">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-teal-700">
              Available services
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              More than a business profile
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Your plan can combine visibility technology with practical digital
              services for your business.
            </p>
          </div>

          <ul className="mt-10 grid gap-x-10 gap-y-8 border-t border-slate-300 pt-8 sm:grid-cols-2 lg:grid-cols-3">
            {includedServices.map((service) => (
              <li key={service.title}>
                <h3 className="font-semibold text-slate-950">
                  {service.title}
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {service.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* which plan */}
      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Which plan fits your business?
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Start with your current business goals. You do not need to buy
              every service immediately.
            </p>
          </div>

          <div className="border-t border-slate-200">
            {planGuidance.map((plan) => (
              <article
                key={plan.title}
                className="border-b border-slate-200 py-6"
              >
                <p className="text-sm text-slate-500">
                  {plan.label}
                  {plan.recommended && (
                    <span className="ml-2 font-medium text-teal-700">
                      Recommended
                    </span>
                  )}
                </p>
                <h3 className="mt-1 text-xl font-semibold text-slate-950">
                  {plan.title}
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                  {plan.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* questions */}
      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            Pricing questions
          </h2>
          <p className="mt-3 text-slate-600">
            Important information before choosing your plan.
          </p>

          <div className="mt-8 border-t border-slate-300">
            {frequentlyAskedQuestions.map((item) => (
              <details
                key={item.question}
                className="group border-b border-slate-300 py-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-semibold text-slate-950">
                  {item.question}
                  <span className="text-xl text-slate-500 transition group-open:rotate-45">
                    +
                  </span>
                </summary>

                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* closing call to action */}
      <section className="bg-[#10104b] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto flex max-w-[1250px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              Make your business easier to discover.
            </h2>
            <p className="mt-3 leading-7 text-white/70">
              Create your business profile or speak with us about a custom
              visibility plan.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
            >
              Get started
            </Link>

            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold transition hover:bg-white/10"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
