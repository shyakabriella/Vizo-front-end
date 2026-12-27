"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Item = { title: string; description: string };
type Step = { number: string; title: string; description: string };

export type IndustryPageProps = {
  heroImage: string;
  heroAlt: string;
  title: string;
  intro: string;
  points: string[];
  registerHref: string;
  registerLabel: string;
  auditHref: string;
  auditLabel: string;
  contactHref: string;

  chips: string[];

  infoTitle: string;
  infoIntro: string;
  information: Item[];
  video?: { src: string; poster: string; title: string; text: string };

  servicesTitle: string;
  servicesIntro: string;
  services: Item[];
  note: Item;

  questions: string[];
  aiTitle: string;
  aiIntro: string;
  aiPoints: string[];

  stepsTitle: string;
  steps: Step[];

  ctaTitle: string;
  ctaText: string;
};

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

const primaryButton =
  "inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-7 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300";
const outlineButton =
  "inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-7 text-sm font-semibold transition hover:bg-white/10";

export function IndustryPage(props: IndustryPageProps) {
  const { video } = props;

  const informationList = (
    <ul
      className={`mt-10 grid gap-x-10 gap-y-8 border-t border-slate-200 pt-8 sm:grid-cols-2 ${
        video ? "" : "lg:grid-cols-3"
      }`}
    >
      {props.information.map((item) => (
        <li key={item.title}>
          <h3 className="font-semibold text-slate-950">{item.title}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {item.description}
          </p>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="overflow-hidden bg-white">
      {/* banner */}
      <section className="relative overflow-hidden bg-[#07152b] pt-24 text-white">
        <Image
          src={props.heroImage}
          alt={props.heroAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061225]/90 via-[#061225]/60 to-transparent" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-5 py-12 sm:px-8 lg:px-12 lg:py-20">
          <div className="max-w-2xl">
            <h1 className="fade-up text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              {props.title}
            </h1>

            <p
              className="fade-up mt-4 text-base leading-7 text-slate-100"
              style={{ animationDelay: "150ms" }}
            >
              {props.intro}
            </p>

            <div
              className="fade-up mt-6 flex flex-col gap-3 sm:flex-row"
              style={{ animationDelay: "250ms" }}
            >
              <Link href={props.registerHref} className={primaryButton}>
                {props.registerLabel}
              </Link>
              <Link href={props.auditHref} className={outlineButton}>
                {props.auditLabel}
              </Link>
            </div>

            <p
              className="fade-up mt-5 text-sm text-slate-200"
              style={{ animationDelay: "350ms" }}
            >
              {props.points.join(" · ")}
            </p>
          </div>
        </div>
      </section>

      {/* what it covers */}
      <section className="border-b border-slate-200 px-5 py-6 sm:px-8 lg:px-12">
        <p className="mx-auto max-w-[1400px] text-sm text-slate-600">
          {props.chips.join(" · ")}
        </p>
      </section>

      {/* business information */}
      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1350px]">
          {video ? (
            <div className="grid items-start gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
              <Reveal>
                <div className="relative min-h-[420px] overflow-hidden rounded-xl bg-[#07152b]">
                  <video
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster={video.poster}
                    className="absolute inset-0 size-full object-cover"
                  >
                    <source src={video.src} type="video/mp4" />
                  </video>
                  <div className="absolute inset-x-4 bottom-4 rounded-lg bg-[#07152b]/85 p-5 text-white">
                    <h3 className="font-semibold">{video.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-300">
                      {video.text}
                    </p>
                  </div>
                </div>
              </Reveal>

              <Reveal>
                <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
                  {props.infoTitle}
                </h2>
                <p className="mt-4 max-w-xl leading-7 text-slate-600">
                  {props.infoIntro}
                </p>
                {informationList}
              </Reveal>
            </div>
          ) : (
            <Reveal>
              <div className="max-w-2xl">
                <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
                  {props.infoTitle}
                </h2>
                <p className="mt-4 leading-7 text-slate-600">
                  {props.infoIntro}
                </p>
              </div>
              {informationList}
            </Reveal>
          )}
        </div>
      </section>

      {/* visibility services */}
      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <Reveal>
            <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              {props.servicesTitle}
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-slate-600">
              {props.servicesIntro}
            </p>

            <div className="mt-6 border-l-2 border-teal-500 pl-4">
              <h3 className="font-semibold text-slate-950">
                {props.note.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {props.note.description}
              </p>
            </div>
          </Reveal>

          <Reveal>
            <ul className="grid gap-x-10 gap-y-8 border-t border-slate-300 pt-8 sm:grid-cols-2">
              {props.services.map((service) => (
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
          </Reveal>
        </div>
      </section>

      {/* AI questions */}
      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1350px] items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div className="rounded-xl bg-[#07152b] p-6 text-white sm:p-8">
              <p className="text-sm font-medium text-teal-300">
                Questions customers may ask AI
              </p>
              <ol className="mt-4 divide-y divide-white/15">
                {props.questions.map((question, index) => (
                  <li key={question} className="flex gap-4 py-4">
                    <span className="text-sm font-semibold text-teal-300">
                      {index + 1}
                    </span>
                    <span className="text-sm leading-6 text-slate-200">
                      {question}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>

          <Reveal>
            <h2 className="text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              {props.aiTitle}
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-slate-600">
              {props.aiIntro}
            </p>
            <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-slate-700">
              {props.aiPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* steps */}
      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1350px]">
          <Reveal>
            <p className="text-sm font-semibold text-teal-700">How it works</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              {props.stepsTitle}
            </h2>
          </Reveal>

          <Reveal>
            <ol className="mt-10 grid gap-8 border-t border-slate-300 pt-8 md:grid-cols-2 lg:grid-cols-4">
              {props.steps.map((step) => (
                <li key={step.number}>
                  <span className="text-sm font-semibold text-teal-700">
                    {step.number}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* closing call to action */}
      <section className="bg-[#10104b] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto flex max-w-[1250px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              {props.ctaTitle}
            </h2>
            <p className="mt-3 leading-7 text-white/70">{props.ctaText}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={props.registerHref} className={primaryButton}>
              Get started
            </Link>
            <Link href={props.contactHref} className={outlineButton}>
              Talk to Vizo
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
