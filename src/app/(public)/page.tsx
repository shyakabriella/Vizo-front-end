import { BusinessTypes } from "@/components/public/business-types";
import { HomeDomainRequest } from "@/components/public/home-domain-request";
import { HomeHero } from "@/components/public/home-hero";
import { HomeSitesSection } from "@/components/public/home-sites-section";
import { HowVizoWorks } from "@/components/public/how-vizo-works";
import { PricingSection } from "@/components/public/pricing-section";
import { VisibilityAudit } from "@/components/public/visibility-audit";
import { VizoSolutions } from "@/components/public/vizo-solutions";
import { approvedPrices } from "@/lib/domain-prices";

/** Approved prices are read again at most once a minute. */
export const revalidate = 60;

export default async function HomePage() {
  return (
    <main className="overflow-hidden bg-white">
      <HomeHero />
      <HomeDomainRequest prices={await approvedPrices()} />
      <HowVizoWorks />
      <HomeSitesSection />
      <VizoSolutions />
      <BusinessTypes />
      <VisibilityAudit />
      <PricingSection />
    </main>
  );
}
