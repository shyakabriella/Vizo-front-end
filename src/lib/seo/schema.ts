import type { Faq } from "../../config/home-faq.ts";
import { publicPages, type PublicPath } from "../../config/public-pages.ts";
import { absoluteUrl, vizo } from "../../config/vizo.ts";

export type SchemaNode = Record<string, unknown>;

export const organizationId = `${vizo.url}/#organization`;
export const websiteId = `${vizo.url}/#website`;

/** Safe to put inside a script element. Undefined values are left out. */
export function serializeSchema(nodes: SchemaNode[]): string {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
}

export function organizationSchema(): SchemaNode {
  const areaServed = vizo.serviceAreas.map((name) => ({ "@type": "Country", name }));

  return {
    "@type": "Organization",
    "@id": organizationId,
    name: vizo.name,
    legalName: vizo.legalName ?? undefined,
    url: vizo.url,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl(vizo.logo.path),
      width: vizo.logo.width,
      height: vizo.logo.height,
    },
    description: vizo.description,
    telephone: vizo.phone.href,
    email: vizo.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: vizo.address.city,
      addressCountry: vizo.address.countryCode,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      telephone: vizo.phone.href,
      email: vizo.email,
      url: absoluteUrl("/contact"),
      areaServed,
    },
    areaServed,
    sameAs: vizo.socialProfiles.length ? vizo.socialProfiles.map((profile) => profile.url) : undefined,
  };
}

export function websiteSchema(): SchemaNode {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    name: vizo.name,
    url: vizo.url,
    description: vizo.description,
    inLanguage: "en",
    publisher: { "@id": organizationId },
  };
}

export function breadcrumbSchema(id: string, items: { name: string; url: string }[]): SchemaNode {
  return {
    "@type": "BreadcrumbList",
    "@id": id,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** WebPage (or a more exact type) with its breadcrumbs. */
export function pageSchema(path: PublicPath): SchemaNode[] {
  const page = publicPages[path];
  const url = absoluteUrl(path);
  const aboutVizo = path === "/" || page.type === "AboutPage" || page.type === "ContactPage";
  const node: SchemaNode = {
    "@type": page.type ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: "en",
    isPartOf: { "@id": websiteId },
    about: aboutVizo ? { "@id": organizationId } : undefined,
  };

  if (path === "/") return [node];

  const trail: PublicPath[] = ["/", ...(page.parent ? [page.parent] : []), path];
  const breadcrumbId = `${url}#breadcrumb`;

  return [
    { ...node, breadcrumb: { "@id": breadcrumbId } },
    breadcrumbSchema(breadcrumbId, trail.map((item) => ({ name: publicPages[item].name, url: absoluteUrl(item) }))),
  ];
}

export function faqSchema(path: PublicPath, items: Faq[]): SchemaNode {
  const url = absoluteUrl(path);

  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    isPartOf: { "@id": `${url}#webpage` },
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function serviceSchema(path: PublicPath, name: string): SchemaNode {
  const url = absoluteUrl(path);

  return {
    "@type": "Service",
    "@id": `${url}#service`,
    name,
    serviceType: name,
    description: publicPages[path].description,
    url,
    provider: { "@id": organizationId },
    areaServed: vizo.serviceAreas.map((area) => ({ "@type": "Country", name: area })),
  };
}
