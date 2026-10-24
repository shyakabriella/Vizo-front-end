import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  type DirectoryBusiness,
  type DirectoryOffering,
  directoryOfferingUrl,
  getPublicBusiness,
} from "@/lib/public-directory";

export const revalidate = 300;

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function displayPlace(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  const trimmed = value.trim();

  if (trimmed && trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/\b[a-z]/g, (character) => character.toUpperCase());
  }

  return trimmed;
}

function locationLabel(business: DirectoryBusiness): string {
  const location = business.locations[0];

  if (!location) {
    return "";
  }

  return [
    displayPlace(location.sector),
    displayPlace(location.city),
    displayPlace(location.country),
  ]
    .filter(Boolean)
    .filter(
      (value, index, values) =>
        values.findIndex(
          (item) => item.toLowerCase() === value.toLowerCase(),
        ) === index,
    )
    .join(", ");
}

function discoveryCategory(business: DirectoryBusiness): string {
  const businessType = business.business_type?.trim();

  if (!businessType) {
    return "Local business";
  }

  const normalized = businessType.toLowerCase();

  if (normalized.includes("salon") && normalized.includes("spa")) {
    return "Beauty salon and spa";
  }

  if (normalized.includes("salon")) {
    return "Beauty salon";
  }

  return businessType;
}

function discoveryHeadline(business: DirectoryBusiness): string {
  const place = locationLabel(business);
  const category = discoveryCategory(business);

  return place ? `${category} in ${place}` : category;
}

function descriptionFor(business: DirectoryBusiness): string {
  if (business.description) {
    return business.description.slice(0, 160);
  }

  const place = locationLabel(business);

  const serviceNames = business.offerings
    .slice(0, 5)
    .map((offering) => offering.name);

  const serviceText =
    serviceNames.length > 0 ? ` offering ${serviceNames.join(", ")}` : "";

  return `${business.name} is a ${discoveryCategory(business).toLowerCase()}${
    place ? ` in ${place}` : ""
  }${serviceText}.`.slice(0, 160);
}

function schemaBusinessType(business: DirectoryBusiness): string {
  const type = business.business_type?.toLowerCase().trim() || "";

  if (type.includes("salon")) {
    return "BeautySalon";
  }

  if (type.includes("restaurant")) {
    return "Restaurant";
  }

  if (type.includes("hotel")) {
    return "Hotel";
  }

  return "LocalBusiness";
}

function withDiscoveryAttribution(value: string | null): string | null {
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

function priceLabel(offering: DirectoryOffering): string | null {
  if (offering.pricing_type === "free") {
    return "Free";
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

function buildStructuredData(business: DirectoryBusiness) {
  const location = business.locations[0];

  const place = locationLabel(business);

  const sameAs = [
    business.website,
    location?.google_maps_url,
    ...Object.values(business.social_links ?? {}),
  ]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index);

  const openingHoursSpecification =
    location?.opening_hours
      .filter((hours) => !hours.is_closed && hours.opens_at && hours.closes_at)
      .map((hours) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${dayNames[hours.day_of_week]}`,
        opens: hours.opens_at?.slice(0, 5),
        closes: hours.closes_at?.slice(0, 5),
      })) ?? [];

  const offers = business.offerings.map((offering) => {
    const isProduct = offering.type === "product";

    const itemOffered: Record<string, unknown> = {
      "@type": isProduct ? "Product" : "Service",

      name: offering.name,

      description:
        offering.short_description || offering.description || undefined,

      url: directoryOfferingUrl(business, offering),
    };

    if (!isProduct) {
      itemOffered.provider = {
        "@id": `${business.public_url}#business`,
      };

      if (place) {
        itemOffered.areaServed = {
          "@type": "Place",
          name: place,
        };
      }
    }

    const offer: Record<string, unknown> = {
      "@type": "Offer",
      itemOffered,
    };

    if (offering.price) {
      offer.price = offering.price;
    }

    if (offering.currency) {
      offer.priceCurrency = offering.currency;
    }

    return offer;
  });

  const streetAddress = location
    ? [location.street_address, displayPlace(location.sector)]
        .filter(Boolean)
        .join(", ")
    : "";

  return {
    "@context": "https://schema.org",

    "@type": schemaBusinessType(business),

    "@id": `${business.public_url}#business`,

    name: business.name,

    legalName: business.legal_name || undefined,

    description: business.description || descriptionFor(business),

    url: business.website || business.public_url,

    mainEntityOfPage: business.public_url,

    telephone: business.phone || location?.phone || undefined,

    email: business.email || location?.email || undefined,

    image: business.cover_image || business.logo || undefined,

    address: location
      ? {
          "@type": "PostalAddress",

          streetAddress: streetAddress || undefined,

          addressLocality:
            displayPlace(location.city) ||
            displayPlace(location.sector) ||
            undefined,

          addressRegion:
            displayPlace(location.province) ||
            displayPlace(location.district) ||
            undefined,

          addressCountry: displayPlace(location.country) || undefined,
        }
      : undefined,

    geo:
      location?.latitude && location?.longitude
        ? {
            "@type": "GeoCoordinates",

            latitude: location.latitude,

            longitude: location.longitude,
          }
        : undefined,

    areaServed: place
      ? {
          "@type": "Place",
          name: place,
        }
      : undefined,

    openingHoursSpecification:
      openingHoursSpecification.length > 0
        ? openingHoursSpecification
        : undefined,

    sameAs: sameAs.length > 0 ? sameAs : undefined,

    hasOfferCatalog:
      offers.length > 0
        ? {
            "@type": "OfferCatalog",

            name: `${business.name} services and offerings`,

            itemListElement: offers,
          }
        : undefined,

    makesOffer: offers.length > 0 ? offers : undefined,
  };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const business = await getPublicBusiness(slug);

  if (!business) {
    return {
      title: "Business not found | Vizo",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const place = locationLabel(business);

  const title = [business.name, discoveryHeadline(business)]
    .filter(Boolean)
    .join(" | ");

  const description = descriptionFor(business);

  return {
    title,
    description,
    alternates: {
      canonical: business.public_url,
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
      url: business.public_url,
      images:
        business.cover_image || business.logo
          ? [business.cover_image || business.logo!]
          : undefined,
    },
  };
}

export default async function BusinessPage({ params }: PageProps) {
  const { slug } = await params;

  const business = await getPublicBusiness(slug);

  if (!business) {
    notFound();
  }

  const location = business.locations[0];

  const website = withDiscoveryAttribution(business.website);

  const structuredData = buildStructuredData(business);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <main className="min-h-screen bg-slate-50">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
            <Link
              href="/business"
              className="text-sm font-bold text-blue-700 hover:underline"
            >
              ← Vizo Business Directory
            </Link>

            <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_320px]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700">
                    {business.business_type || "Business"}
                  </span>

                  {location?.sector && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                      {location.sector}
                    </span>
                  )}
                </div>

                <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
                  {business.name}
                </h1>

                <p className="mt-3 text-base font-black text-blue-700 sm:text-lg">
                  {discoveryHeadline(business)}
                </p>

                {business.description && (
                  <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600 sm:text-lg">
                    {business.description}
                  </p>
                )}

                {business.offerings.length > 0 && (
                  <p className="mt-4 max-w-4xl text-sm leading-7 text-slate-600">
                    <span className="font-black text-slate-900">
                      Available services:
                    </span>{" "}
                    {business.offerings
                      .map((offering) => offering.name)
                      .join(", ")}
                    .
                  </p>
                )}

                <div className="mt-7 flex flex-wrap gap-3">
                  {website && (
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-black text-white transition hover:bg-blue-700"
                    >
                      Visit official website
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

              {(business.cover_image || business.logo) && (
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
                  <img
                    src={business.cover_image || business.logo || ""}
                    alt={`${business.name} in ${location?.sector || location?.city || ""}`}
                    className="h-full min-h-64 w-full object-cover"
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
                Services and offerings
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Published services and products available from {business.name}.
              </p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {business.offerings.map((offering) => {
                  const action = withDiscoveryAttribution(offering.action_url);

                  return (
                    <article
                      key={offering.id}
                      className="overflow-hidden rounded-2xl border border-slate-200"
                    >
                      {offering.image_url && (
                        <img
                          src={offering.image_url}
                          alt={`${offering.name} at ${business.name}`}
                          className="h-48 w-full object-cover"
                        />
                      )}

                      <div className="p-5">
                        {offering.category && (
                          <p className="text-xs font-black uppercase tracking-[0.12em] text-blue-600">
                            {offering.category}
                          </p>
                        )}

                        <h3 className="mt-2 text-lg font-black text-slate-950">
                          <Link
                            href={directoryOfferingUrl(business, offering)}
                            className="transition hover:text-blue-700"
                          >
                            {offering.name}
                          </Link>
                        </h3>

                        {(offering.short_description ||
                          offering.description) && (
                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {offering.short_description || offering.description}
                          </p>
                        )}

                        {priceLabel(offering) && (
                          <p className="mt-4 font-black text-slate-950">
                            {priceLabel(offering)}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap gap-4">
                          <Link
                            href={directoryOfferingUrl(business, offering)}
                            className="inline-flex text-sm font-black text-blue-700 hover:underline"
                          >
                            View details →
                          </Link>

                          {action && (
                            <a
                              href={action}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex text-sm font-black text-slate-600 hover:text-blue-700 hover:underline"
                            >
                              Official service →
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            {location && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-black text-slate-950">Location</h2>

                <address className="mt-4 not-italic text-sm leading-6 text-slate-600">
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
                    .map((part) => (
                      <div key={part}>{part}</div>
                    ))}
                </address>

                {location.google_maps_url && (
                  <a
                    href={location.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex font-bold text-blue-700 hover:underline"
                  >
                    View on Google Maps
                  </a>
                )}
              </section>
            )}

            {location?.opening_hours?.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-black text-slate-950">
                  Opening hours
                </h2>

                <dl className="mt-4 space-y-3">
                  {location.opening_hours.map((hour) => (
                    <div
                      key={`${hour.day_of_week}-${hour.period}`}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <dt className="font-bold text-slate-700">
                        {dayNames[hour.day_of_week]}
                      </dt>

                      <dd className="text-right text-slate-500">
                        {hour.is_closed
                          ? "Closed"
                          : `${hour.opens_at?.slice(0, 5)} – ${hour.closes_at?.slice(0, 5)}`}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <section className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black text-slate-950">
                Business data
              </h2>

              <div className="mt-4 space-y-2 text-sm">
                <a
                  href={business.machine_readable.llms}
                  className="block font-bold text-blue-700 hover:underline"
                >
                  AI-readable information
                </a>

                <a
                  href={business.machine_readable.schema}
                  className="block font-bold text-blue-700 hover:underline"
                >
                  Schema.org data
                </a>

                <a
                  href={business.machine_readable.profile}
                  className="block font-bold text-blue-700 hover:underline"
                >
                  Public profile data
                </a>
              </div>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}
