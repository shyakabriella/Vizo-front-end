import Link from "next/link";

import { emailLink, phoneLink, place, vizo, whatsappLink } from "@/config/vizo";

const linkClass = "font-semibold text-teal-800 underline underline-offset-4 hover:text-teal-600";

/** Says plainly what Vizo is, who it is for and how to reach it. */
export function HomeAbout() {
  return (
    <section aria-labelledby="home-about" className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto grid max-w-[1300px] gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <p className="text-sm font-semibold text-teal-700">About Vizo</p>
          <h2 id="home-about" className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            A business discovery and visibility platform.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">{vizo.description}</p>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Developed by AsyncAfrica in {place}.{" "}
            <Link href="/about" className={linkClass}>Read more about Vizo</Link>
          </p>
        </div>

        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-950">For businesses</dt>
            <dd className="mt-1 text-sm leading-6 text-slate-600">
              Restaurants, hotels, salons, shops, clinics and service
              businesses use Vizo to manage a profile, publish a{" "}
              <Link href="/websites" className={linkClass}>website</Link> and
              check their visibility.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-950">For customers</dt>
            <dd className="mt-1 text-sm leading-6 text-slate-600">
              Browse the{" "}
              <Link href="/business" className={linkClass}>Vizo business directory</Link>{" "}
              to see services, prices, locations and opening hours, then
              contact the business directly.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-950">Where we work</dt>
            <dd className="mt-1 text-sm leading-6 text-slate-600">
              Vizo is based in {place} and serves businesses in{" "}
              {vizo.serviceAreas.join(", ")}.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-950">Contact Vizo</dt>
            <dd className="mt-1 space-y-1 text-sm leading-6 text-slate-600">
              <p>Phone: <a href={phoneLink} className={linkClass}>{vizo.phone.label}</a></p>
              <p>
                WhatsApp:{" "}
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="Message Vizo on WhatsApp" className={linkClass}>
                  {vizo.whatsapp.label}
                </a>
              </p>
              <p>Email: <a href={emailLink()} className={`${linkClass} break-all`}>{vizo.email}</a></p>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
