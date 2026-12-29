import Link from "next/link";

import type { Faq } from "@/config/home-faq";

/** Uses details elements, so every answer is in the HTML even while it is closed. */
export function HomeFaq({ items }: { items: Faq[] }) {
  return (
    <section aria-labelledby="faq" className="bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-3xl">
        <h2 id="faq" className="scroll-mt-6 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
          Frequently asked questions
        </h2>

        <div className="mt-8 border-t border-slate-200">
          {items.map((item) => (
            <details key={item.question} className="group border-b border-slate-200 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-semibold text-slate-950">
                <h3>{item.question}</h3>
                <span aria-hidden className="text-xl text-slate-500 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">{item.answer}</p>
            </details>
          ))}
        </div>

        <p className="mt-8 text-sm text-slate-600">
          Have another question?{" "}
          <Link href="/contact" className="font-semibold text-teal-800 underline underline-offset-4 hover:text-teal-600">
            Contact Vizo
          </Link>
        </p>
      </div>
    </section>
  );
}
