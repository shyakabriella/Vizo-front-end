import { IndustryPage } from "@/components/public/industry-page";
import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata("/solutions/retail");

export default function RetailSolutionPage() {
  return (
    <>
      <PageJsonLd path="/solutions/retail" />
      <IndustryPage
        heroImage="/retail-hero.png"
        heroAlt="Customers shopping inside a modern retail store"
        title="Make your store and products easier to discover."
        intro="Organize products, prices, store locations and opening hours for search engines, Maps, advertising and AI discovery."
        points={[
          "Keep your current store system",
          "Publish product information",
          "Improve local discovery",
        ]}
        registerHref="/register?business_type=retail"
        registerLabel="Add your retail business"
        auditHref="/audit?business_type=retail"
        auditLabel="Audit store visibility"
        contactHref="/contact?subject=retail-visibility"
        chips={[
          "Products",
          "Prices",
          "Categories",
          "Locations",
          "Delivery",
          "Store details",
        ]}
        infoTitle="Help customers understand what your store sells."
        infoIntro="Build a clear store profile containing the products, prices, locations and fulfilment options customers need."
        information={[
          {
            title: "Store profile",
            description:
              "Business name, store description, contacts, website and retail category.",
          },
          {
            title: "Products",
            description:
              "Product names, categories, descriptions, features and availability.",
          },
          {
            title: "Prices and offers",
            description:
              "Product prices, currencies, discounts and promotional information.",
          },
          {
            title: "Store locations",
            description:
              "Physical locations, service areas, directions and branch information.",
          },
          {
            title: "Opening hours",
            description:
              "Regular working hours, closed days and special holiday schedules.",
          },
          {
            title: "Delivery options",
            description:
              "Pickup, local delivery, delivery areas and customer fulfilment options.",
          },
        ]}
        servicesTitle="Reach shoppers through more channels."
        servicesIntro="Vizo combines accurate store information with SEO, AI visibility, Maps, advertising and social-media support."
        note={{
          title: "Your retail system remains in place",
          description:
            "Vizo does not replace your POS, inventory, payment or e-commerce system. It improves how the business and its products are presented for discovery.",
        }}
        services={[
          {
            title: "Retail SEO",
            description:
              "Improve store, product and category pages for search-engine discovery.",
          },
          {
            title: "AI and GEO visibility",
            description:
              "Prepare store and product information for AI-powered search experiences.",
          },
          {
            title: "Local visibility",
            description:
              "Improve information used by Google Business Profile and Maps.",
          },
          {
            title: "Website Connect",
            description:
              "Connect structured business and product information to your website.",
          },
          {
            title: "Digital advertising",
            description:
              "Promote product categories, offers, locations and seasonal campaigns.",
          },
          {
            title: "Social media",
            description:
              "Present products and promotions consistently across social platforms.",
          },
        ]}
        questions={[
          "Where can I buy a business laptop in Kigali?",
          "Find an electronics store near me that is open today.",
          "Which shop offers local delivery?",
          "Find a store selling affordable computer accessories.",
        ]}
        aiTitle="Prepare your store for detailed product searches."
        aiIntro="Clear product, price, location and delivery information helps discovery platforms understand when your store matches a customer’s request."
        aiPoints={[
          "Clear product names and categories",
          "Useful specifications and descriptions",
          "Accurate store locations and hours",
          "Pickup and delivery information",
        ]}
        stepsTitle="From product information to better discovery"
        steps={[
          {
            number: "01",
            title: "Create the store profile",
            description:
              "Add business information, contacts, locations and opening hours.",
          },
          {
            number: "02",
            title: "Organize products",
            description:
              "Add product categories, descriptions, prices and availability.",
          },
          {
            number: "03",
            title: "Connect the website",
            description:
              "Install Website Connect without replacing the online store.",
          },
          {
            number: "04",
            title: "Improve visibility",
            description:
              "Follow recommendations for search, AI, Maps and content quality.",
          },
        ]}
        ctaTitle="Make your store easier to find."
        ctaText="Create your store profile, organize product information and connect your existing website."
      />
    </>
  );
}
