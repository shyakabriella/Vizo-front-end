import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { hostedStorefront } from "@/features/commerce/hosted";
import { hostedBookingConfiguration } from "@/features/bookings/hosted";
import { hostedRequest } from "@/features/vizo-sites/hosted-request";
import { hostedMetadata, hostedSchema, jsonLdScript } from "@/features/vizo-sites/hosted-seo";
import { resolvePage } from "@/features/vizo-sites/pages-contract";
import { WebsiteRenderer } from "@/features/vizo-sites/renderer";
import { seoPath } from "@/features/vizo-sites/seo-contract";
import { WebsiteConnectScript } from "@/features/vizo-sites/website-connect-script";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ path?: string[] }> };

async function resolveHostedPage({ params }: Props) {
  const path = `/${(await params).path?.join("/") ?? ""}`;
  if (!seoPath.test(path)) return null;
  const request = await hostedRequest();
  if (!request) return null;

  const page = request.site.pages && resolvePage(request.site.pages, path)?.page;
  const destination = page?.path ?? path;
  const metadata = hostedMetadata(request.site, destination, request.origin);
  return metadata && { ...request, path, destination, metadata };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const result = await resolveHostedPage(props);
  if (!result) return { title: { absolute: "Website unavailable" }, robots: { index: false, follow: false } };

  const meta = result.metadata;
  return {
    title: { absolute: meta.title },
    description: meta.description,
    alternates: { canonical: meta.canonical },
    robots: { index: !meta.noindex, follow: true },
    openGraph: {
      type: "website", title: meta.socialTitle, description: meta.socialDescription, url: meta.canonical,
      images: meta.media ? [{ url: meta.media }] : [],
    },
    twitter: {
      card: meta.media ? "summary_large_image" : "summary",
      title: meta.socialTitle, description: meta.socialDescription,
      images: meta.media ? [meta.media] : [],
    },
  };
}

export default async function HostedWebsite(props: Props) {
  const result = await resolveHostedPage(props);
  if (!result) notFound();
  if (result.canonical !== result.host) redirect(`${result.origin}${result.destination}`);
  if (result.destination !== result.path) redirect(result.destination);
  const restaurant = result.site.website.template_key === "restaurant" && Boolean(result.site.professional_composition);
  const [config, commerce] = await Promise.all([hostedBookingConfiguration(), hostedStorefront(restaurant)]);
  const offering = result.site.pages?.offering_routes?.[result.path] ?? result.site.offering_routes?.[result.path];
  const services = config?.services.filter((service) => !offering || service.offering === offering) ?? [];
  const cta = result.site.website.template_key === "restaurant" ? "Reserve a table"
    : result.site.website.template_key === "real-estate" ? "Request a viewing"
    : result.site.website.template_key === "professional" ? "Schedule consultation" : "Book appointment";
  return <>
    <WebsiteConnectScript
      siteId={result.site.website_connect?.site_id}
      scriptUrl={result.site.website_connect?.script_url}
    />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(hostedSchema(result.site, result.path, result.origin)) }} />
    {services.length > 0 && <div className="border-b border-slate-200 bg-white px-4 py-3 text-center">
      <a href={offering ? `/_vizo-booking?service=${encodeURIComponent(offering)}` : "/_vizo-booking"}
        className="font-semibold text-indigo-900 underline">{cta}</a>
    </div>}
    {!restaurant && !!commerce?.items.length && <div className="border-b border-slate-200 bg-white px-4 py-3 text-center">
      <a href="/_vizo-shop" className="font-semibold text-indigo-900 underline">
        {result.site.website.template_key === "restaurant" ? "Order from the menu" : "Shop"}
      </a>
    </div>}
    <WebsiteRenderer
      content={result.site}
      mode="public"
      selectedPath={result.path}
      commerce={restaurant ? commerce ?? undefined : undefined}
    />
  </>;
}
