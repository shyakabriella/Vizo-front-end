import { indexablePaths, publicPages, type PublicPath } from "../../config/public-pages.ts";
import { absoluteUrl, place, vizo } from "../../config/vizo.ts";

const link = (path: PublicPath) => `- [${publicPages[path].name}](${absoluteUrl(path)}): ${publicPages[path].description}`;

/** The text of /llms.txt. Keep it in step with the homepage answers in config/home-faq.ts. */
export function llmsText(domainSales: boolean): string {
  const legal: PublicPath[] = ["/privacy", "/terms", "/cookies", "/domains/terms", "/cloud/terms"];
  const pages = indexablePaths(domainSales).filter((path) => path !== "/" && !legal.includes(path));

  return `# ${vizo.name}

> ${vizo.description}

Vizo is developed by AsyncAfrica in ${place}. It serves businesses in ${vizo.serviceAreas.join(", ")}.

## What is available

- Business profiles: businesses register, then manage their services, products, prices, opening hours, contacts, photos and locations in one place.
- Business discovery: published businesses appear in the public directory, each with its own page. The directory does not sort by distance.
- Vizo Sites: websites built from the business profile, on a vizomap.com address or the business's own domain. Vizo reviews each website before it goes live.
- Website Connect: publishes Vizo business information on a website the business already has.
- Visibility audits: checks of profile completeness, structured data, website reachability and content.
- Website consultation: a website review by the Vizo team, available on request.
- Online ordering: available on approved Vizo websites of supported businesses, such as restaurants. The business arranges payment with the customer.
- Online booking: not open to the public yet. Customers contact the business directly.
- Cloud servers: sizes and monthly prices are published. Ordering is not open yet.
- Domains: ${
    domainSales
      ? "customers can search for a name and order it from a Vizo account, with prices in Rwandan francs. The Vizo team registers the domain within 24 hours after payment is confirmed."
      : "online domain registration is not open yet."
  }

Vizo does not guarantee search rankings or AI recommendations.

## How to register a business

Create an account at ${vizo.url}/register, add the business name and type, complete the profile and publish it from the dashboard.

## Main pages

${pages.map(link).join("\n")}

## Contact

- Phone: ${vizo.phone.label}
- WhatsApp: ${vizo.whatsapp.label}
- Email: ${vizo.email}
- Location: ${place}
${vizo.socialProfiles.map((profile) => `- ${profile.name}: ${profile.url}\n`).join("")}
## Policies

${legal.map(link).join("\n")}
`;
}
