import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { hostedRequest } from "@/features/vizo-sites/hosted-request";
import { hostedStorefront } from "@/features/commerce/hosted";
import { HostedRestaurantCheckout } from "@/features/commerce/restaurant-checkout";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Order and schedule", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default async function CheckoutPage() {
  const site = await hostedRequest();
  if (!site || site.site.website.template_key !== "restaurant" || !site.site.professional_composition) notFound();
  if (site.canonical !== site.host) redirect(`${site.origin}/_vizo-checkout`);
  const catalog = await hostedStorefront(true);
  if (!catalog) notFound();
  return <HostedRestaurantCheckout content={site.site} catalog={catalog} />;
}
