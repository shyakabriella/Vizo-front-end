/**
 * Official Vizo identity. Every public page, the structured data and llms.txt read from here.
 * Only confirmed facts belong in this file. Leave a value null or empty until it is confirmed.
 */
export const vizo = {
  name: "Vizo",
  /** Registered company name. Not confirmed yet, so it is not published. */
  legalName: null as string | null,
  /** The preferred address: the backend, sitemap and Search Console links all use www. */
  url: "https://www.vizomap.com",
  description:
    "Vizo is a digital business discovery and visibility platform that helps businesses establish an online presence, showcase their products and services, and connect with customers.",
  defaultTitle: "Vizo | Business discovery and online visibility platform",
  logo: { path: "/vizo-logo-2026.png", width: 1024, height: 1024 },
  socialImage: {
    path: "/vizo-social-card.png",
    width: 1200,
    height: 630,
    alt: "Vizo: business discovery and online visibility",
  },
  phone: { href: "+250782667888", label: "+250 782 667 888" },
  whatsapp: { number: "250782667888", label: "+250 782 667 888" },
  email: "shyakasamuel800@gmail.com",
  /** City and country only. A street address is not confirmed, so Vizo is not marked up as a LocalBusiness. */
  address: { city: "Kigali", country: "Rwanda", countryCode: "RW" },
  serviceAreas: ["Rwanda"],
  /** Add only official accounts, for example { name: "Facebook", url: "https://www.facebook.com/..." }. */
  socialProfiles: [] as { name: string; url: string }[],
};

export const place = `${vizo.address.city}, ${vizo.address.country}`;

export function absoluteUrl(path: string): string {
  return path === "/" ? vizo.url : `${vizo.url}${path}`;
}

export const phoneLink = `tel:${vizo.phone.href}`;

export function emailLink(subject?: string): string {
  return `mailto:${vizo.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}

export function whatsappLink(
  message = "Hello Vizo, I would like to know more about your services.",
): string {
  return `https://wa.me/${vizo.whatsapp.number}?text=${encodeURIComponent(message)}`;
}
