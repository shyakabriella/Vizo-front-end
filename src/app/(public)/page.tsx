import { BusinessTypes } from "@/components/public/business-types";
import { HomeAbout } from "@/components/public/home-about";
import { HomeDomainRequest } from "@/components/public/home-domain-request";
import { HomeFaq } from "@/components/public/home-faq";
import { HomeHero } from "@/components/public/home-hero";
import { HomeSitesSection } from "@/components/public/home-sites-section";
import { HowVizoWorks } from "@/components/public/how-vizo-works";
import { PageJsonLd } from "@/components/public/json-ld";
import { PricingSection } from "@/components/public/pricing-section";
import { VisibilityAudit } from "@/components/public/visibility-audit";
import { VizoSolutions } from "@/components/public/vizo-solutions";
import { homeFaq } from "@/config/home-faq";
import { domainSearchEnabled } from "@/features/vizo-domains/shared/purchase";
import { approvedPrices } from "@/lib/domain-prices";
import { publicPlans } from "@/lib/public-plans";
import { pageMetadata } from "@/lib/seo/metadata";
import { faqSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata("/");

const questions = homeFaq(domainSearchEnabled);

/** Approved prices are read again at most once a minute. */
export const revalidate = 60;

export default async function HomePage() {
  const [prices, plans] = await Promise.all([approvedPrices(), publicPlans()]);

  return (
    <main className="overflow-hidden bg-white">
      <PageJsonLd path="/" extra={[faqSchema("/", questions)]} />
      <HomeHero />
      <HomeDomainRequest prices={prices} />
      <HowVizoWorks />
      <HomeSitesSection />
      <VizoSolutions />
      <BusinessTypes />
      <VisibilityAudit />
      <PricingSection plans={plans} />
      <HomeAbout />
      <HomeFaq items={questions} />
    </main>
  );
}
