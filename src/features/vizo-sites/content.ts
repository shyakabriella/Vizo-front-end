import { z } from "zod";
import { professionalSnapshotSchema } from "./professional-snapshot-contract";
import { customizationSchema } from "./customization-contract";
import { seoSettings } from "./seo-contract.ts";
import { designSchema } from "./design-contract.ts";

import { offeringRoutes, pageProjection } from "./pages-contract.ts";

export const templateKeys = ["beauty", "restaurant", "hospitality", "retail", "healthcare",
  "education", "real-estate", "travel", "professional", "general"] as const;
export const status = z.enum(["draft", "pending_review", "published", "paused", "suspended"]);
const text = z.string().nullish();
const id = z.string().regex(/^[A-Za-z0-9-]+$/).max(100);
const number = z.union([z.number(), z.string()]).nullish();
const contact = z.object({ email: text, phone: text, whatsapp: text, external_website: text });
const period = z.object({ opens_at: text, closes_at: text });
const media = z.object({ public_id: id, url: z.string(), name: text, alt_text: text, caption: text });
const offering = z.object({
  public_id: id, name: z.string(), slug: z.string(), type: z.string(), category_public_id: text, category_name: text,
  short_description: text, description: text, pricing_type: text, price: number, price_min: number,
  price_max: number, currency: text, unit: text, duration_minutes: number, image_url: text, is_available: z.boolean(),
});
export const contentSchema = z.object({
  website_connect: z.object({
    site_id: id,
    script_url: z.string().url(),
  }).optional(),
  seo: seoSettings.optional(),
  schema_version: z.union([z.literal(1), z.literal(2)]),
  pages: pageProjection.optional(),
  offering_routes: offeringRoutes.optional(),
  preview: z.boolean().optional(),
  design: designSchema.optional(),
  professional_customization: customizationSchema.optional(),
  professional_composition: professionalSnapshotSchema.optional(),
  hero_media: z.object({ primary: text, secondary: text }).optional(),
  media_assets: z.record(z.string(), z.string().regex(/^(?:MED|OFF)-[A-Z0-9]{10}$/)).optional(),
  verified_media: z.record(z.string().regex(/^[a-f0-9]{64}$/), z.object({
    id: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/), sha256: z.string().regex(/^[a-f0-9]{64}$/), url: z.string(),
  })).optional(),
  website: z.object({ public_id: id, slug: z.string(), template_key: z.enum(templateKeys),
    template_name: z.string(), language: text, status: status.optional(), publicly_accessible: z.boolean().optional() }),
  business: z.object({ public_id: id, name: z.string(), description: text, type: text, type_slug: text, currency: text, timezone: text }),
  branding: z.object({ primary_color: z.string(), secondary_color: z.string(), logo: text, cover_image: text,
    logo_media_id: text, cover_media_id: text }),
  navigation: z.array(z.string()), primary_action: z.string(),
  catalog: z.object({ allowed_types: z.array(z.string()), offerings: z.array(offering),
    categories: z.array(z.object({ public_id: id, name: z.string(), description: text, slug: z.string() })) }),
  gallery: z.array(media),
  locations: z.array(z.object({ public_id: id, name: z.string(), is_main: z.boolean(),
    address: z.record(z.string(),text), coordinates: z.object({ latitude: number, longitude: number }),
    contact, google_maps_url: text,
    opening_hours: z.array(z.object({ day_of_week: z.number().int().min(0).max(7), is_closed: z.boolean(), periods: z.array(period) })),
    special_hours: z.array(period.extend({ date: text, period: number, is_closed: z.boolean() })),
  })),
  faqs: z.array(z.object({ public_id: id, title: text, question: text, answer: z.string(), language: text })),
  contact,
  social_links: z.union([z.record(z.string(), z.string()), z.tuple([])]),
  capabilities: z.array(z.string()),
}).refine((content) => content.schema_version === 2 ? Boolean(content.pages) : !content.pages || content.preview === true);
export type WebsiteContent = z.infer<typeof contentSchema>;
export type Offering = z.infer<typeof offering>;
export type TemplateKey = typeof templateKeys[number];

export function safeLink(value: string | null | undefined) {
  if (!value || /[\s\u0000-\u001f\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function imageUrl(value: string | null | undefined, businessId: string,
  apiUrl = process.env.NEXT_PUBLIC_API_URL) {
  const valid = safeLink(value);
  if (!valid || !apiUrl || !/^[A-Za-z0-9-]+$/.test(businessId)) return null;
  try {
    const url = new URL(valid);
    const origin = new URL(apiUrl).origin;
    const path = new RegExp(`^/storage/(?:businesses/${businessId}/media/|offerings/${businessId}/)[A-Za-z0-9_-]+\\.(?:png|jpe?g|webp|gif|avif)$`, "i");
    return url.origin === origin && !url.search && !url.hash && path.test(url.pathname)
      && url.pathname.split("/").includes(businessId) ? url.href : null;
  } catch {
    return null;
  }
}
export const color = (value: string, fallback: string) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
export function ink(value: string) {
  const channels = value.slice(1).match(/../g)!.map((part) => parseInt(part, 16) / 255)
    .map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722 > .179 ? "#000" : "#fff";
}
export function formatPrice(item: Offering, currency: string | null | undefined, language: string | null | undefined) {
  function money(value: typeof item.price) {
    if (value == null || typeof value === "string" && !/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) < 0) return null;
    const code = item.currency || currency;
    if (!code || !/^[A-Z]{3}$/.test(code)) return null;
    try {
      return new Intl.NumberFormat(language || "en-RW", { style: "currency", currency: code,
        currencyDisplay: "code", maximumFractionDigits: 2 }).format(Number(value));
    } catch { return null; }
  }
  switch (item.pricing_type) {
    case "free": return "Free";
    case "contact": case "contact_for_price": return "Contact for price";
    case "from": case "starting_from": { const price = money(item.price_min ?? item.price); return price && `From ${price}`; }
    case "range": { const min = money(item.price_min); const max = money(item.price_max); return min && max && Number(item.price_min) <= Number(item.price_max) ? `${min} – ${max}` : null; }
    case "fixed": return money(item.price);
    default: return null;
  }
}

export const sections: Record<string, string> = {
  home: "Home", about: "About", contact: "Contact", gallery: "Gallery",
  services: "Services", products: "Products", menu: "Menu", rooms: "Rooms",
  experiences: "Experiences", packages: "Packages", programs: "Programs",
  properties: "Properties", locations: "Locations", hours: "Opening hours", faqs: "FAQs",
};
export const offeringType: Record<string,string> = {
  services: "service", products: "product", menu: "menu_item", rooms: "room",
  experiences: "experience", packages: "package", programs: "service", properties: "product",
};
const miscellaneousSections: Partial<Record<TemplateKey, Record<string, string>>> = {
  beauty: { product: "services", package: "services" },
  restaurant: { product: "menu", package: "menu" },
  hospitality: { menu_item: "services", package: "rooms" },
  retail: { package: "products" },
  education: { package: "services", other: "services" },
  "real-estate": { other: "services" },
  travel: { service: "experiences" },
  professional: { package: "services", other: "services" },
  general: { product: "services", other: "services" },
};

export function offeringsFor(content: WebsiteContent, section: string) {
  const fallbacks = miscellaneousSections[content.website.template_key];
  return content.catalog.offerings.filter((item) => item.is_available && content.catalog.allowed_types.includes(item.type)
    && (fallbacks && Object.hasOwn(fallbacks, item.type) ? fallbacks[item.type] === section : item.type === offeringType[section]));
}

export function visibleSections(content: WebsiteContent, hasGallery: boolean) {
  const optional = content.navigation.filter((section) => {
    if (section === "about") return Boolean(content.business.description);
    if (section === "gallery") return hasGallery;
    if (section === "locations" || section === "hours") return content.locations.length > 0;
    if (section === "faqs") return content.faqs.length > 0;
    return Object.hasOwn(offeringType, section) && offeringsFor(content, section).length > 0;
  });
  return ["home", ...new Set(optional), "contact"];
}
