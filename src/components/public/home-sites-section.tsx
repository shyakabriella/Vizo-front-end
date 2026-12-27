import { Check } from "lucide-react";
import Link from "next/link";

const features = [
  "A website built from your business information",
  "Designs made for your type of business",
  "Products, services and prices from your Vizo profile",
  "Online ordering for supported businesses",
  "Your own domain, or a vizomap.com address",
  "Pages, menus, photos and colours you can change",
  "Information prepared for search engines and AI assistants",
];

export function HomeSitesSection() {
  return (
    <section
      aria-labelledby="home-sites"
      className="bg-white px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative h-[300px] overflow-hidden rounded-xl bg-slate-950 sm:h-[420px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/business-types/hospitality.jpg"
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <p className="text-xl font-semibold text-white">
              One profile. One website. Always the same information.
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-200">
              Update your services or hours in Vizo and use them on your
              website.
            </p>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-teal-700">Vizo Sites</p>
          <h2
            id="home-sites"
            className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl"
          >
            Your business deserves its own website.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
            Create a professional website without starting from an empty page.
            Vizo uses the information you already manage and helps you keep it up
            to date.
          </p>
          <ul className="mt-6 space-y-3">
            {features.map((feature) => (
              <li key={feature} className="flex gap-3 text-sm text-slate-700">
                <Check
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-teal-600"
                />
                {feature}
              </li>
            ))}
          </ul>
          <Link
            href="/websites"
            className="mt-8 inline-flex h-12 items-center justify-center rounded-md bg-slate-950 px-7 text-sm font-semibold text-white transition hover:bg-teal-500 hover:text-slate-950"
          >
            Explore Vizo Sites
          </Link>
        </div>
      </div>
    </section>
  );
}
