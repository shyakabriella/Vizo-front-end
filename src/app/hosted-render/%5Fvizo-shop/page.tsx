import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hostedStorefront } from "@/features/commerce/hosted";
import { Storefront } from "@/features/commerce/storefront";
import { color } from "@/features/vizo-sites/content";
import { hostedRequest } from "@/features/vizo-sites/hosted-request";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Shop", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default async function ShopPage() {
  const [site, catalog] = await Promise.all([hostedRequest(), hostedStorefront()]);
  if (!site || !catalog) notFound();
  if (site.canonical !== site.host) redirect(`${site.origin}/_vizo-shop`);
  const brand = color(site.site.branding.primary_color, "#312e81");
  const media = Object.fromEntries(site.site.catalog.offerings.flatMap((item) =>
    item.image_url && /^\/site-media\/[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(item.image_url)
      ? [[item.public_id, item.image_url]] : []));

  return <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
    <div className="mx-auto max-w-6xl space-y-4">
      <Link href="/" prefetch={false} className="text-sm font-semibold underline" style={{ color: brand }}>{site.site.business.name}</Link>
      <Storefront initial={catalog} media={media} />
    </div>
  </main>;
}
