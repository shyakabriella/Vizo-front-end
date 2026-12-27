import { hostedRequest } from "./hosted-request";
import { hostedRobots, hostedSchema, hostedSitemap } from "./hosted-seo";

const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff" };
type Resource = "robots.txt" | "sitemap.xml" | "llms.txt" | "profile.json" | "schema.json";

export async function hostedResource(name: Resource) {
  const request = await hostedRequest();
  if (!request) return new Response("Website unavailable.", {
    status: 404, headers: { ...headers, "X-Robots-Tag": "noindex", "Content-Type": "text/plain; charset=utf-8" },
  });

  const { site, origin, date } = request;
  if (request.canonical !== request.host && name !== "robots.txt") {
    return new Response(null, { status: 307, headers: { ...headers, Location: `${origin}/${name}` } });
  }

  if (name === "robots.txt") return new Response(hostedRobots(site, origin), {
    headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
  });
  if (name === "sitemap.xml") return new Response(hostedSitemap(site, origin, date), {
    headers: { ...headers, "Content-Type": "application/xml; charset=utf-8" },
  });
  if (name === "schema.json") return Response.json(hostedSchema(site, "/", origin), { headers });

  const profile = {
    version: 1,
    name: site.business.name,
    description: site.business.description,
    business_type: site.business.type,
    source: `${origin}/`,
    ...(date && { source_revision_created_at: date }),
    locations: site.locations,
    contact: site.contact,
    social_links: site.social_links,
    offerings: site.catalog.offerings.filter((item) => item.is_available),
    faqs: site.faqs,
  };
  if (name === "profile.json") return Response.json(profile, { headers });
  const clean = (line: string) => line.replace(/[\u0000-\u001f\u007f<>]/g, " ").trim();
  const llms = `# ${clean(profile.name)}\n\n${clean(profile.description || "")}\n\n## Official resources\n\n- [Business website](${origin}/)\n- [Approved facts](${origin}/profile.json)\n- [Structured data](${origin}/schema.json)\n`;
  return new Response(llms, { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
}
