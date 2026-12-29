import {
  type DirectoryBusiness,
  type DirectoryLocation,
  type DirectoryOffering,
  directoryOfferingUrl,
} from "../public-directory.ts";
import type { SchemaNode } from "./schema.ts";

/**
 * Structured data for businesses listed on Vizo.
 * It only uses data the business published. Vizo's own contacts must never be used as a fallback here.
 */

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The first match wins, so exact categories come before general ones. */
const typeRules: [RegExp, string | string[]][] = [
  [/\b(auto|car|vehicle|motor)\b.*\b(repair|service)|\b(garage|mechanic)\b/, "AutoRepair"],
  [/\b(barber|hair)/, "HairSalon"],
  [/\b(salon|spa|beauty)\b/, "BeautySalon"],
  [/\b(cafe|café|coffee)/, "CafeOrCoffeeShop"],
  [/\brestaurant/, "Restaurant"],
  [/\bhotel/, "Hotel"],
  [/\btravel\b|\btour\b|\btours\b/, "TravelAgency"],
  [/\breal estate\b/, "RealEstateAgent"],
  [/\bclinic/, "MedicalClinic"],
  // A school is not a LocalBusiness in Schema.org, so both types are needed for opening hours.
  [/\bschool/, ["School", "LocalBusiness"]],
  [/\b(retail|store|shop|supermarket)\b/, "Store"],
  [/\bprofessional\b/, "ProfessionalService"],
];

export function businessSchemaType(businessType: string | null): string | string[] {
  const type = businessType?.toLowerCase() ?? "";

  return typeRules.find(([pattern]) => pattern.test(type))?.[1] ?? "LocalBusiness";
}

export function businessId(business: DirectoryBusiness): string {
  return `${business.public_url}#business`;
}

/** Businesses often type places in capitals. */
export function displayPlace(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? "";

  return trimmed && trimmed === trimmed.toUpperCase()
    ? trimmed.toLowerCase().replace(/\b[a-z]/g, (character) => character.toUpperCase())
    : trimmed;
}

export function mainLocation(business: DirectoryBusiness): DirectoryLocation | null {
  return business.locations.find((location) => location.is_main) ?? business.locations[0] ?? null;
}

function webAddress(value: string | null | undefined): value is string {
  return Boolean(value && /^https?:\/\//i.test(value));
}

function openingHours(location: DirectoryLocation | null) {
  const hours = (location?.opening_hours ?? [])
    .filter((item) => !item.is_closed && item.opens_at && item.closes_at && dayNames[item.day_of_week])
    .map((item) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${dayNames[item.day_of_week]}`,
      opens: item.opens_at?.slice(0, 5),
      closes: item.closes_at?.slice(0, 5),
    }));

  return hours.length ? hours : undefined;
}

function postalAddress(location: DirectoryLocation | null) {
  if (!location) return undefined;

  const sector = displayPlace(location.sector);

  return {
    "@type": "PostalAddress",
    streetAddress: [location.street_address, sector].filter(Boolean).join(", ") || undefined,
    addressLocality: displayPlace(location.city) || sector || undefined,
    addressRegion: displayPlace(location.province) || displayPlace(location.district) || undefined,
    addressCountry: displayPlace(location.country) || undefined,
  };
}

/** The facts shared by the business page and its offering pages, so both describe the same entity. */
export function businessSchema(business: DirectoryBusiness, description?: string): SchemaNode {
  const location = mainLocation(business);
  const images = [business.cover_image, business.logo].filter(webAddress);
  const profiles = [business.website, ...Object.values(business.social_links ?? {})].filter(webAddress);

  return {
    "@type": businessSchemaType(business.business_type),
    "@id": businessId(business),
    name: business.name,
    legalName: business.legal_name || undefined,
    description: business.description || description,
    url: business.website || business.public_url,
    mainEntityOfPage: business.public_url,
    telephone: business.phone || location?.phone || undefined,
    email: business.email || location?.email || undefined,
    logo: webAddress(business.logo) ? business.logo : undefined,
    image: images.length ? images : undefined,
    address: postalAddress(location),
    geo:
      location?.latitude && location.longitude
        ? { "@type": "GeoCoordinates", latitude: location.latitude, longitude: location.longitude }
        : undefined,
    hasMap: webAddress(location?.google_maps_url) ? location?.google_maps_url : undefined,
    openingHoursSpecification: openingHours(location),
    sameAs: profiles.length ? [...new Set(profiles)] : undefined,
  };
}

function offeringType(offering: DirectoryOffering): string {
  if (offering.type === "product") return "Product";
  if (offering.type === "menu_item") return "MenuItem";
  return "Service";
}

export function offerCatalogSchema(business: DirectoryBusiness): SchemaNode | undefined {
  if (!business.offerings.length) return undefined;

  return {
    "@type": "OfferCatalog",
    name: `${business.name} services and offerings`,
    itemListElement: business.offerings.map((offering) => {
      const type = offeringType(offering);

      return {
        "@type": "Offer",
        price: offering.price || undefined,
        priceCurrency: offering.price ? offering.currency || undefined : undefined,
        itemOffered: {
          "@type": type,
          name: offering.name,
          description: offering.short_description || offering.description || undefined,
          url: directoryOfferingUrl(business, offering),
          provider: type === "Service" ? { "@id": businessId(business) } : undefined,
        },
      };
    }),
  };
}
