import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hostedBookingConfiguration } from "@/features/bookings/hosted";
import { BookingFlow } from "@/features/bookings/public-flow";
import { hostedRequest } from "@/features/vizo-sites/hosted-request";
import { color, ink } from "@/features/vizo-sites/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Bookings", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default async function HostedBookingPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const [site, config, search] = await Promise.all([hostedRequest(), hostedBookingConfiguration(), searchParams]);
  if (!site || !config?.services.length) notFound();
  if (site.canonical !== site.host) redirect(`${site.origin}/_vizo-booking`);
  const brand = color(site.site.branding.primary_color, "#312e81");
  return <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/" prefetch={false} className="text-sm font-semibold underline" style={{ color: brand }}>{site.site.business.name}</Link>
      <BookingFlow config={config} brand={brand} foreground={ink(brand)} initialOffering={search.service} />
    </div>
  </main>;
}
