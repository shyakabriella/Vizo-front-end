import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  type DirectoryBusiness,
  type DirectoryOffering,
  directoryOfferingUrl,
  getPublicOfferingPage,
} from "@/lib/public-directory";

export const revalidate = 300;

interface PageProps {
  params: Promise<{
    slug: string;
    kind: string;
    offeringSlug: string;
  }>;
}

function mainLocation(business: DirectoryBusiness) {
  return (
    business.locations.find((location) => location.is_main) ??
    business.locations[0] ??
    null
  );
}

function placeLabel(business: DirectoryBusiness): string {
  const location = mainLocation(business);

  if (!location) {
    return "";
  }

  return [location.sector, location.city, location.country]
    .filter(Boolean)
    .join(", ");
}

function priceLabel(offering: DirectoryOffering): string | null {
  if (offering.pricing_type === "free") {
    return "Free";
  }

  if (offering.pricing_type === "contact") {
    return "Contact for price";
  }

  const currency = offering.currency || "RWF";

  if (offering.price_min && offering.price_max) {
    return `${currency} ${Number(
      offering.price_min,
    ).toLocaleString()} – ${Number(offering.price_max).toLocaleString()}`;
  }

  if (offering.price) {
    const prefix = offering.pricing_type === "from" ? "From " : "";

    return `${prefix}${currency} ${Number(offering.price).toLocaleString()}`;
  }

  return null;
}

function discoveryUrl(value: string | null): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    url.searchParams.set("vizo_source", "discovery");

    return url.toString();
  } catch {
    return value;
  }
}

function pageDescription(
  business: DirectoryBusiness,
  offering: DirectoryOffering,
): string {
  const place = placeLabel(business);

  const introduction =
    offering.short_description ||
    offering.description ||
    `${offering.name} offered by ${business.name}.`;

  const suffix = place
    ? ` Available at ${business.name} in ${place}.`
    : ` Available from ${business.name}.`;

  return `${introduction}${suffix}`.slice(0, 160);
}

function structuredData(
  business: DirectoryBusiness,
  offering: DirectoryOffering,
) {
  const location = mainLocation(business);

  const pageUrl = directoryOfferingUrl(business, offering);

  const offer: Record<string, unknown> = {
    "@type": "Offer",
    url: pageUrl,
    availability: "https://schema.org/InStock",
  };

  if (offering.price) {
    offer.price = offering.price;
  }

  if (offering.currency) {
    offer.priceCurrency = offering.currency;
  }

  if (offering.price_min && offering.price_max) {
    offer.priceSpecification = {
      "@type": "PriceSpecification",
      minPrice: offering.price_min,
      maxPrice: offering.price_max,
      priceCurrency: offering.currency || "RWF",
    };
  }

  const provider = {
    "@type": "LocalBusiness",
    "@id": `${business.public_url}#business`,
    name: business.name,
    url: business.public_url,
    telephone: business.phone || undefined,
    image: business.logo || business.cover_image || undefined,
    address: location
      ? {
          "@type": "PostalAddress",
          streetAddress: location.street_address || undefined,
          addressLocality: location.sector || location.city || undefined,
          addressRegion: location.district || location.province || undefined,
          addressCountry: location.country || undefined,
        }
      : undefined,
  };

  const service = {
    "@type": offering.type === "product" ? "Product" : "Service",
    "@id": `${pageUrl}#offering`,
    name: offering.name,
    description:
      offering.description || offering.short_description || undefined,
    url: pageUrl,
    image:
      offering.image_url || business.cover_image || business.logo || undefined,
    provider: offering.type === "product" ? undefined : provider,
    brand:
      offering.type === "product"
        ? {
            "@type": "Brand",
            name: business.name,
          }
        : undefined,
    offers: offer,
    areaServed: location
      ? {
          "@type": "Place",
          name: [location.sector, location.city, location.country]
            .filter(Boolean)
            .join(", "),
        }
      : undefined,
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      service,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Vizo Business Directory",
            item: "https://www.me.asyncafrica.com/business",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: business.name,
            item: business.public_url,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: offering.name,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, kind, offeringSlug } = await params;

  const result = await getPublicOfferingPage(slug, kind, offeringSlug);

  if (!result) {
    return {
      title: "Offering not found | Vizo",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const { business, offering } = result;

  const location = mainLocation(business);

  const place = location?.sector || location?.city || "";

  const title = [
    place ? `${offering.name} in ${place}` : offering.name,
    business.name,
  ]
    .filter(Boolean)
    .join(" | ");

  const description = pageDescription(business, offering);

  const canonical = directoryOfferingUrl(business, offering);

  return {
    title,
    description,

    alternates: {
      canonical,
    },

    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },

    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,

      images:
        offering.image_url || business.cover_image || business.logo
          ? [offering.image_url || business.cover_image || business.logo!]
          : undefined,
    },
  };
}

export default async function OfferingPage({ params }: PageProps) {
  const { slug, kind, offeringSlug } = await params;

  const result = await getPublicOfferingPage(slug, kind, offeringSlug);

  if (!result) {
    notFound();
  }

  const { business, offering } = result;

  const location = mainLocation(business);

  const place = location?.sector || location?.city || "";

  const price = priceLabel(offering);

  const action =
    discoveryUrl(offering.action_url) || discoveryUrl(business.website);

  const schema = structuredData(business, offering);

  const related = business.offerings
    .filter((item) => item.id !== offering.id)
    .slice(0, 4);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />

      <main className="min-h-screen bg-slate-50">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
            <nav className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-500">
              <Link
                href="/business"
                className="hover:text-blue-700 hover:underline"
              >
                Business Directory
              </Link>

              <span>/</span>

              <Link
                href={`/business/${business.slug}`}
                className="hover:text-blue-700 hover:underline"
              >
                {business.name}
              </Link>

              <span>/</span>

              <span className="text-slate-800">{offering.name}</span>
            </nav>

            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
              <div>
                <div className="flex flex-wrap gap-2">
                  {offering.category && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-blue-700">
                      {offering.category}
                    </span>
                  )}

                  {place && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
                      {place}
                    </span>
                  )}
                </div>

                <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
                  {offering.name}
                  {place ? ` in ${place}` : ""}
                </h1>

                <p className="mt-4 text-lg font-bold text-blue-700">
                  {business.name}
                </p>

                {(offering.description || offering.short_description) && (
                  <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600 sm:text-lg">
                    {offering.description || offering.short_description}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap gap-3">
                  {action && (
                    <a
                      href={action}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-black text-white transition hover:bg-blue-700"
                    >
                      View or book service
                    </a>
                  )}

                  {business.phone && (
                    <a
                      href={`tel:${business.phone}`}
                      className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-black text-slate-800 hover:border-slate-400"
                    >
                      Call business
                    </a>
                  )}

                  {business.whatsapp && (
                    <a
                      href={`https://wa.me/${business.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-black text-slate-800 hover:border-slate-400"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>

              {offering.image_url && (
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
                  <img
                    src={offering.image_url}
                    alt={`${offering.name} at ${business.name}${place ? ` in ${place}` : ""}`}
                    className="h-full min-h-72 w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-8">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-black text-slate-950">
                About {offering.name}
              </h2>

              <p className="mt-4 leading-8 text-slate-600">
                {offering.description ||
                  offering.short_description ||
                  `${offering.name} is available from ${business.name}.`}
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {price && (
                  <div className="rounded-2xl bg-slate-50 p-5">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Price
                    </p>

                    <p className="mt-2 text-xl font-black text-slate-950">
                      {price}
                    </p>
                  </div>
                )}

                {offering.duration_minutes && (
                  <div className="rounded-2xl bg-slate-50 p-5">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Duration
                    </p>

                    <p className="mt-2 text-xl font-black text-slate-950">
                      {offering.duration_minutes} minutes
                    </p>
                  </div>
                )}
              </div>
            </section>

            {related.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-2xl font-black text-slate-950">
                  More from {business.name}
                </h2>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {related.map((item) => (
                    <Link
                      key={item.id}
                      href={directoryOfferingUrl(business, item)}
                      className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50/30"
                    >
                      <p className="font-black text-slate-950">{item.name}</p>

                      {item.short_description && (
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                          {item.short_description}
                        </p>
                      )}

                      <span className="mt-3 inline-flex text-sm font-black text-blue-700">
                        View details →
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black text-slate-950">Provided by</h2>

              <Link
                href={`/business/${business.slug}`}
                className="mt-3 block text-lg font-black text-blue-700 hover:underline"
              >
                {business.name}
              </Link>

              {business.business_type && (
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  {business.business_type}
                </p>
              )}
            </section>

            {location && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-black text-slate-950">Location</h2>

                <address className="mt-4 not-italic text-sm leading-7 text-slate-600">
                  {[
                    location.street_address,
                    location.village,
                    location.cell,
                    location.sector,
                    location.district,
                    location.city,
                    location.country,
                  ]
                    .filter(Boolean)
                    .map((item) => (
                      <div key={item}>{item}</div>
                    ))}
                </address>

                {location.google_maps_url && (
                  <a
                    href={location.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex text-sm font-black text-blue-700 hover:underline"
                  >
                    View on Google Maps →
                  </a>
                )}
              </section>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
