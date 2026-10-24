import type { Metadata } from "next";
import Link from "next/link";

import { getPublicBusinesses } from "@/lib/public-directory";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Businesses on Vizo",
  description:
    "Discover businesses, services and local providers published on Vizo.",
  alternates: {
    canonical: "https://www.me.asyncafrica.com/business",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function BusinessesPage() {
  const businesses = await getPublicBusinesses();

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
            Vizo Business Directory
          </p>

          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
            Discover businesses on Vizo
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
            Browse published businesses, their services, locations, opening
            hours and official websites.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {businesses.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8">
            <p className="font-semibold text-slate-600">
              No published businesses are available yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => {
              const location = [
                business.sector,
                business.city,
                business.country,
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <article
                  key={business.id}
                  className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <p className="text-xs font-black uppercase tracking-[0.14em] text-blue-600">
                    {business.business_type || "Business"}
                  </p>

                  <h2 className="mt-2 text-xl font-black text-slate-950">
                    <Link
                      href={`/business/${business.slug}`}
                      className="hover:text-blue-700"
                    >
                      {business.name}
                    </Link>
                  </h2>

                  {location && (
                    <p className="mt-2 text-sm font-semibold text-slate-500">
                      {location}
                    </p>
                  )}

                  {business.description && (
                    <p className="mt-4 line-clamp-4 text-sm leading-6 text-slate-600">
                      {business.description}
                    </p>
                  )}

                  <div className="mt-auto pt-6">
                    <Link
                      href={`/business/${business.slug}`}
                      className="inline-flex rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                    >
                      View business
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
