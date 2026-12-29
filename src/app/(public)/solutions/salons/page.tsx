import { IndustryPage } from "@/components/public/industry-page";
import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata("/solutions/salons");

export default function SalonsSolutionPage() {
  return (
    <>
      <PageJsonLd path="/solutions/salons" />
      <IndustryPage
        heroImage="/salon-hero.png"
        heroAlt="Professional hair salon and spa services"
        title="Help customers discover your beauty and wellness services."
        intro="Organize services, prices, opening hours and locations for search engines, maps, social media and AI discovery."
        points={[
          "Keep your current website",
          "Publish services and prices",
          "Improve local visibility",
        ]}
        registerHref="/register?business_type=salon-spa"
        registerLabel="Add your business"
        auditHref="/audit?business_type=salon-spa"
        auditLabel="Audit salon visibility"
        contactHref="/contact?subject=salon-spa-visibility"
        chips={[
          "Hair styling",
          "Makeup",
          "Massage",
          "Skincare",
          "Manicure",
          "Pedicure",
        ]}
        video={{
          src: "/vizo-salon.mp4",
          poster: "/salon-hero.png",
          title: "Present your services visually",
          text: "Combine accurate service information with professional images and video content.",
        }}
        infoTitle="Make every service clear and easy to discover."
        infoIntro="Customers need more than a business name. They want services, prices, opening hours, location and information about the experience they can expect."
        information={[
          {
            title: "Business profile",
            description:
              "Salon or spa name, description, contacts, location and business type.",
          },
          {
            title: "Services",
            description:
              "Hair styling, makeup, massage, skincare, manicure and other services.",
          },
          {
            title: "Prices and duration",
            description:
              "Service prices, expected duration and important preparation details.",
          },
          {
            title: "Opening hours",
            description:
              "Working hours, closed days, special schedules and booking availability.",
          },
          {
            title: "Location",
            description:
              "Accurate address, service areas, directions and available home services.",
          },
          {
            title: "Business images",
            description:
              "Photos of services, staff, facilities and completed beauty work.",
          },
        ]}
        servicesTitle="Reach customers through more digital channels."
        servicesIntro="Vizo combines accurate service information with SEO, AI visibility, Maps, advertising and social-media support."
        note={{
          title: "Your booking system remains unchanged",
          description:
            "Vizo improves business visibility. It does not replace your appointment, payment or salon-management system.",
        }}
        services={[
          {
            title: "Salon and spa SEO",
            description:
              "Improve service and location pages for traditional search engines.",
          },
          {
            title: "AI and GEO visibility",
            description:
              "Prepare services, prices and locations for AI-powered discovery.",
          },
          {
            title: "Google Maps",
            description:
              "Improve local information used by Google Business Profile and Maps.",
          },
          {
            title: "Website Connect",
            description:
              "Connect structured salon information to an existing website.",
          },
          {
            title: "Digital advertising",
            description:
              "Promote beauty services, packages, special offers and new locations.",
          },
          {
            title: "Social media",
            description:
              "Present services and visual work consistently across social platforms.",
          },
        ]}
        questions={[
          "Find a professional salon near me that is open today.",
          "Where can I get bridal makeup in Kigali?",
          "Find a spa offering deep tissue massage.",
          "Which salon offers manicure and pedicure services?",
        ]}
        aiTitle="Prepare for detailed customer searches."
        aiIntro="Customers search using service type, price, location, availability and desired experience. Clear information helps discovery platforms find relevant matches."
        aiPoints={[
          "Clear service names and descriptions",
          "Accurate prices and expected duration",
          "Location and home-service options",
          "Opening hours and availability",
        ]}
        stepsTitle="From service information to better visibility"
        steps={[
          {
            number: "01",
            title: "Create the business profile",
            description:
              "Add the salon or spa identity, location, contacts and description.",
          },
          {
            number: "02",
            title: "Add services and prices",
            description:
              "Organize service categories, descriptions, prices and duration.",
          },
          {
            number: "03",
            title: "Connect the website",
            description:
              "Install Website Connect without replacing the current website.",
          },
          {
            number: "04",
            title: "Monitor visibility",
            description: "Measure completeness, structured data and AI readiness.",
          },
        ]}
        ctaTitle="Make your services easier to discover."
        ctaText="Create your profile, publish services and connect your existing website."
      />
    </>
  );
}
