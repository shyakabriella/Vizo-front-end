"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";

const contactOptions = [
  {
    title: "Email us",
    value: "shyakas83@gmail.com",
    description: "For general questions, partnerships and support.",
    href: "mailto:shyakas83@gmail.com",
  },
  {
    title: "Call us",
    value: "+250 782 667 888",
    description: "Speak directly with the AsyncAfrica team.",
    href: "tel:+250782667888",
  },
  {
    title: "WhatsApp",
    value: "+250 782 667 888",
    description: "Send a quick message about your business.",
    href: "https://wa.me/250782667888?text=Hello%20Vizo%2C%20I%20would%20like%20to%20learn%20more%20about%20business%20visibility.",
  },
  {
    title: "Location",
    value: "Kigali, Rwanda",
    description: "Vizo is developed by AsyncAfrica.",
    href: "https://www.google.com/maps/search/?api=1&query=Kigali%2C%20Rwanda",
  },
];

const inquiryTypes = [
  "General question",
  "Business visibility audit",
  "Website Connect",
  "SEO and GEO",
  "AI visibility",
  "Google Business Profile",
  "Digital advertising",
  "Social media",
  "Website development",
  "Partnership",
  "Technical support",
];

const faqs = [
  {
    question: "Can Vizo work with my existing website?",
    answer:
      "Yes. Website Connect is designed to connect Vizo to an existing website without replacing its current design or content.",
  },
  {
    question: "Can I use Vizo without technical experience?",
    answer:
      "Yes. Business owners can manage their information through Vizo, and our team can assist with technical installation when required.",
  },
  {
    question: "Which businesses can use Vizo?",
    answer:
      "Vizo can support hotels, restaurants, salons, spas, retail businesses, clinics and professional service businesses.",
  },
  {
    question: "Does Vizo guarantee Google or AI rankings?",
    answer:
      "No platform can honestly guarantee a specific ranking or AI recommendation. Vizo improves the quality, consistency and accessibility of your business information.",
  },
];

const aboutPoints = [
  {
    title: "Developed by AsyncAfrica",
    text: "Vizo is a business visibility product developed in Kigali, Rwanda.",
  },
  {
    title: "Different business types",
    text: "We support hospitality, restaurants, beauty, retail and professional services.",
  },
  {
    title: "Search and AI visibility",
    text: "We help organize business information for modern discovery platforms.",
  },
];

const fieldClass =
  "mt-2 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

export default function ContactPage() {
  const [submitting, setSubmitting] = useState(false);

  function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    const form = new FormData(event.currentTarget);

    const name = String(form.get("name") ?? "");
    const email = String(form.get("email") ?? "");
    const phone = String(form.get("phone") ?? "");
    const business = String(form.get("business") ?? "");
    const inquiry = String(form.get("inquiry") ?? "");
    const message = String(form.get("message") ?? "");

    const subject = encodeURIComponent(
      `Vizo enquiry: ${inquiry || "General question"}`,
    );

    const body = encodeURIComponent(
      [
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone || "Not provided"}`,
        `Business: ${business || "Not provided"}`,
        `Inquiry: ${inquiry}`,
        "",
        "Message:",
        message,
      ].join("\n"),
    );

    window.location.href = `mailto:shyakas83@gmail.com?subject=${subject}&body=${body}`;

    window.setTimeout(() => {
      setSubmitting(false);
    }, 1000);
  }

  return (
    <main className="overflow-hidden bg-white">
      {/* banner */}
      <section className="bg-[#10104b] pt-24 text-white">
        <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.3fr_0.7fr] lg:px-12 lg:py-12">
          <div className="max-w-3xl">
            <h1 className="fade-up text-3xl font-bold leading-tight sm:text-4xl">
              Let’s improve your business visibility.
            </h1>

            <p
              className="fade-up mt-3 max-w-2xl text-base leading-7 text-slate-200"
              style={{ animationDelay: "150ms" }}
            >
              Tell us about your business and the visibility challenges you want
              to solve. We will help you identify the right next step.
            </p>

            <p
              className="fade-up mt-4 text-sm text-slate-300"
              style={{ animationDelay: "250ms" }}
            >
              Business visibility guidance · Technical support · Custom
              solutions
            </p>
          </div>

          <div
            className="fade-up border-l border-white/20 pl-6"
            style={{ animationDelay: "350ms" }}
          >
            <p className="text-sm text-slate-300">Contact availability</p>
            <p className="mt-1 text-xl font-semibold">Monday to Friday</p>
            <p className="mt-1 text-sm text-slate-300">
              8:00 AM – 5:00 PM, Central Africa Time
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-400">
              You can still send an email or WhatsApp message outside these
              hours. The team will respond when available.
            </p>
          </div>
        </div>
      </section>

      {/* contact details */}
      <section className="border-b border-slate-200 px-5 py-10 sm:px-8 lg:px-12">
        <ul className="mx-auto grid max-w-[1400px] gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {contactOptions.map((option) => (
            <li key={option.title}>
              <p className="text-sm text-slate-500">{option.title}</p>
              <a
                href={option.href}
                target={option.href.startsWith("http") ? "_blank" : undefined}
                rel={
                  option.href.startsWith("http")
                    ? "noopener noreferrer"
                    : undefined
                }
                className="mt-1 block font-semibold text-slate-950 underline-offset-4 hover:text-teal-700 hover:underline"
              >
                {option.value}
              </a>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {option.description}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* form */}
      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] gap-10 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              Tell us what your business needs.
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Share some information about your business and the service you are
              interested in.
            </p>

            <dl className="mt-8 space-y-5">
              {aboutPoints.map((point) => (
                <div key={point.title}>
                  <dt className="font-semibold text-slate-950">
                    {point.title}
                  </dt>
                  <dd className="mt-1 text-sm leading-6 text-slate-600">
                    {point.text}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <form
            onSubmit={submitContact}
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="text-sm font-medium text-slate-700"
                >
                  Full name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Your full name"
                  className={`${fieldClass} h-11`}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="text-sm font-medium text-slate-700"
                >
                  Email address
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={`${fieldClass} h-11`}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-phone"
                  className="text-sm font-medium text-slate-700"
                >
                  Phone number
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+250 ..."
                  className={`${fieldClass} h-11`}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-business"
                  className="text-sm font-medium text-slate-700"
                >
                  Business name
                </label>
                <input
                  id="contact-business"
                  name="business"
                  type="text"
                  placeholder="Your business name"
                  className={`${fieldClass} h-11`}
                />
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="contact-inquiry"
                className="text-sm font-medium text-slate-700"
              >
                What do you need help with?
              </label>
              <select
                id="contact-inquiry"
                name="inquiry"
                required
                defaultValue=""
                className={`${fieldClass} h-11`}
              >
                <option value="" disabled>
                  Select a service
                </option>
                {inquiryTypes.map((inquiry) => (
                  <option key={inquiry} value={inquiry}>
                    {inquiry}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-5">
              <label
                htmlFor="contact-message"
                className="text-sm font-medium text-slate-700"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={6}
                placeholder="Tell us about your business and what you want to improve..."
                className={`${fieldClass} resize-y py-3 leading-6`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-md bg-[#10104b] px-7 text-sm font-semibold text-white transition hover:bg-[#1c1c6b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Opening email..." : "Continue with email"}
            </button>

            <p className="mt-4 text-center text-xs leading-5 text-slate-500">
              This opens your email application with the completed message. It
              does not store the message on the website.
            </p>
          </form>
        </div>
      </section>

      {/* questions */}
      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            Common questions
          </h2>

          <div className="mt-8 border-t border-slate-200">
            {faqs.map((item) => (
              <details
                key={item.question}
                className="group border-b border-slate-200 py-5"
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

      {/* whatsapp */}
      <section className="bg-[#10104b] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto flex max-w-[1250px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              Prefer a quick conversation? Send us a WhatsApp message.
            </h2>
            <p className="mt-3 leading-7 text-white/70">
              Tell us your business name and the visibility service you are
              interested in.
            </p>
          </div>

          <a
            href="https://wa.me/250782667888?text=Hello%20Vizo%2C%20I%20would%20like%20to%20discuss%20my%20business%20visibility."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300"
          >
            Open WhatsApp
          </a>
        </div>
      </section>
    </main>
  );
}
