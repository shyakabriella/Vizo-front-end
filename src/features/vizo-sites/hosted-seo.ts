import { sections, visibleSections, safeLink, type WebsiteContent } from "./content.ts";
import { seoPath } from "./seo-contract.ts";

export function hostedPages(site: WebsiteContent) {
  const routes = new Map<string, { label: string; title?: string | null; description?: string | null; offering?: WebsiteContent["catalog"]["offerings"][number] }>();
  routes.set("/", { label: "Home" });

  if (site.pages) {
    for (const page of site.pages.pages) {
      if (
        !page.archived
        && seoPath.test(page.path)
        && !page.path.startsWith("/dashboard")
        && !page.path.startsWith("/admin")
        && !page.path.startsWith("/hosted-render")
      ) {
        routes.set(page.path, { label: page.title, title: page.seo_title, description: page.seo_description || page.description });
      }
    }
  } else {
    for (const section of visibleSections(site, site.gallery.length > 0)) {
      if (section !== "home") routes.set(`/${section}`, { label: sections[section] });
    }
  }

  const offerings = new Map(site.catalog.offerings.filter((item) => item.is_available).map((item) => [item.public_id, item]));
  for (const [path, id] of Object.entries(site.pages?.offering_routes ?? site.offering_routes ?? {})) {
    const offering = offerings.get(id);
    if (offering && seoPath.test(path) && !routes.has(path)) {
      routes.set(path, { label: offering.name, description: offering.short_description || offering.description, offering });
    }
  }

  return routes;
}

export function hostedMetadata(site: WebsiteContent, path: string, origin: string) {
  const page = hostedPages(site).get(path);
  if (!page) return null;
  const settings = site.seo;
  const overrides = settings?.pages && !Array.isArray(settings.pages) && Object.hasOwn(settings.pages, path) ? settings.pages[path] : undefined;
  const defaults = settings?.defaults;
  const name = site.business.name;
  const title = overrides?.title?.trim()
    || (path === "/" ? defaults?.title?.trim() : undefined)
    || page.title?.trim()
    || (path === "/" ? name : `${page.label} — ${name}`);
  const fallbackDescription = path === "/"
    ? site.business.description
    : `${page.label} — ${name}.`;

  const description = overrides?.description?.trim()
    || (path === "/" ? defaults?.description?.trim() : undefined)
    || page.description?.trim()
    || fallbackDescription;
  const preference = overrides?.social_image ?? defaults?.social_image;
  const image = preference === "none" ? null : preference === "logo" ? site.branding.logo : site.branding.cover_image;
  const media = image && /^\/site-media\/[0-9A-HJKMNP-TV-Z]{26}$/.test(image) ? `${origin}${image}` : null;
  const noindex = overrides?.noindex ?? defaults?.noindex ?? false;

  return {
    title,
    description: description || undefined,
    canonical: `${origin}${path}`,
    noindex,
    socialTitle: overrides?.social_title?.trim()
      || (path === "/" ? defaults?.social_title?.trim() : undefined)
      || title,
    socialDescription: overrides?.social_description?.trim()
      || (path === "/" ? defaults?.social_description?.trim() : undefined)
      || description
      || undefined,
    media,
    page,
  };
}

export function hostedRobots(site: WebsiteContent, origin: string) {
  const directives = ["User-agent: *", "Allow: /"];
  if (site.seo?.search_crawlers === false) {
    for (const agent of ["Googlebot", "Bingbot"]) directives.push("", `User-agent: ${agent}`, "Disallow: /");
  }
  if (site.seo?.ai_search === false) directives.push("", "User-agent: OAI-SearchBot", "Disallow: /");
  if (site.seo?.ai_training !== true) directives.push("", "User-agent: GPTBot", "Disallow: /");
  if (site.seo?.search_crawlers !== false) directives.push("", `Sitemap: ${origin}/sitemap.xml`);
  return directives.join("\n") + "\n";
}

const escapeXml = (value: string) => value
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");

export function hostedSitemap(site: WebsiteContent, origin: string, date?: string) {
  const lastmod = date && /^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2})$/.test(date) ? date : null;
  const entries = Array.from(hostedPages(site).keys())
    .sort()
    .flatMap((path) => {
    const metadata = hostedMetadata(site, path, origin);
    if (!metadata || metadata.noindex || site.seo?.search_crawlers === false) return [];
    return [`<url><loc>${escapeXml(metadata.canonical)}</loc>${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ""}</url>`];
  });
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`;
}

const categories: Record<WebsiteContent["website"]["template_key"], string> = {
  beauty: "BeautySalon", restaurant: "Restaurant", hospitality: "Hotel", retail: "Store",
  healthcare: "MedicalClinic", education: "EducationalOrganization", "real-estate": "RealEstateAgent",
  travel: "TravelAgency", professional: "ProfessionalService", general: "LocalBusiness",
};
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function hostedSchema(site: WebsiteContent, path: string, origin: string) {
  const meta = hostedMetadata(site, path, origin);
  if (!meta) return null;
  const entity = `${origin}/#business`;
  const location = site.locations.find((entry) => entry.is_main) ?? site.locations[0];
  const address = location && {
    "@type": "PostalAddress",
    streetAddress: location.address.street_address || undefined,
    addressLocality: location.address.city || location.address.district || undefined,
    addressRegion: location.address.province || undefined,
    addressCountry: location.address.country || undefined,
  };
  const time = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
  const hours = location?.opening_hours.flatMap((day) => day.is_closed || !days[day.day_of_week] ? [] :
    day.periods.flatMap((period) => period.opens_at && period.closes_at && time.test(period.opens_at) && time.test(period.closes_at)
      ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${days[day.day_of_week]}`, opens: period.opens_at, closes: period.closes_at }] : []));
  const links = Array.isArray(site.social_links) ? [] : Object.values(site.social_links).flatMap((value) => safeLink(value) ?? []);
  const item = meta.page.offering;
  const price = item?.price;
  const currency = item?.currency || site.business.currency;
  const offer = (item?.type === "product" || item?.type === "service")
    && item.pricing_type === "fixed" && price != null && /^\d+(?:\.\d+)?$/.test(String(price)) && /^[A-Z]{3}$/.test(currency ?? "")
      ? { "@type": "Offer", price: String(price), priceCurrency: currency, url: meta.canonical } : undefined;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": categories[site.website.template_key], "@id": entity, name: site.business.name, url: `${origin}/`,
        description: site.business.description || undefined, telephone: site.contact.phone || undefined,
        address: address && Object.values(address).filter(Boolean).length > 1 ? address : undefined,
        openingHoursSpecification: hours?.length ? hours : undefined, sameAs: links.length ? links : undefined,
      },
      { "@type": "WebSite", "@id": `${origin}/#site`, name: site.business.name, url: `${origin}/`, publisher: { "@id": entity } },
      { "@type": "WebPage", "@id": `${meta.canonical}#page`, name: meta.title, url: meta.canonical,
        inLanguage: site.website.language || undefined, isPartOf: { "@id": `${origin}/#site` }, about: { "@id": entity } },
      ...(path === "/" ? [] : [{ "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
        { "@type": "ListItem", position: 2, name: meta.page.label, item: meta.canonical },
      ] }]),
      ...(item?.type === "service" || item?.type === "product" ? [{
        "@type": item.type === "service" ? "Service" : "Product", "@id": `${meta.canonical}#offering`,
        name: item.name, description: item.description || item.short_description || undefined, url: meta.canonical,
        ...(item.type === "service" ? { provider: { "@id": entity } } : {}), offers: offer,
      }] : []),
    ],
  };
}

export const jsonLdScript = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c");
