/** Search title and description of every indexable Vizo page. Also used by the sitemap, structured data and llms.txt. */
export type PublicPage = {
  /** Short name, used in breadcrumbs and llms.txt. */
  name: string;
  title: string;
  description: string;
  type?: "AboutPage" | "ContactPage" | "CollectionPage";
  parent?: PublicPath;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
};

export type PublicPath =
  | "/" | "/business" | "/websites" | "/domains" | "/domains/terms" | "/cloud" | "/cloud/terms" | "/solutions" | "/solutions/salons"
  | "/solutions/restaurants" | "/solutions/hotels" | "/solutions/retail" | "/how-it-works" | "/pricing"
  | "/audit" | "/about" | "/contact" | "/help" | "/privacy" | "/terms" | "/cookies";

export const publicPages: Record<PublicPath, PublicPage> = {
  "/": {
    name: "Home",
    title: "Vizo | Business discovery and online visibility platform",
    description:
      "Vizo helps businesses build an online presence, show their products and services, and connect with customers through profiles, websites and domains.",
    frequency: "weekly", priority: 1,
  },
  "/business": {
    name: "Business directory",
    title: "Businesses on Vizo",
    description:
      "Discover businesses published on Vizo. See their services, locations, opening hours and official websites.",
    type: "CollectionPage", frequency: "daily", priority: 0.9,
  },
  "/websites": {
    name: "Vizo Sites",
    title: "Business websites with Vizo Sites",
    description:
      "Create a business website from your Vizo profile, with designs for your type of business, your own domain and search-ready information.",
    frequency: "monthly", priority: 0.8,
  },
  "/domains": {
    name: "Domains",
    title: "Search and register a domain name",
    description:
      "Search, register and manage your domain with Vizo. Prices in Rwandan francs. No registered business or Vizo website needed.",
    frequency: "weekly", priority: 0.8,
  },
  "/domains/terms": {
    name: "Domain registration terms",
    title: "Domain registration terms",
    description: "The terms for registering a domain name with Vizo.",
    parent: "/domains", frequency: "yearly", priority: 0.2,
  },
  "/cloud": {
    name: "Cloud servers",
    title: "Cloud servers and monthly prices",
    description:
      "See the sizes and monthly prices of Vizo cloud servers in Rwandan francs.",
    frequency: "weekly", priority: 0.6,
  },
  "/cloud/terms": {
    name: "Vizo Cloud terms",
    title: "Vizo Cloud terms",
    description: "The terms for renting a cloud server from Vizo.",
    parent: "/cloud", frequency: "yearly", priority: 0.2,
  },
  "/solutions": {
    name: "Solutions",
    title: "Business visibility solutions",
    description:
      "Manage one business profile, publish structured data, connect your website and see what is holding your visibility back.",
    frequency: "monthly", priority: 0.7,
  },
  "/solutions/salons": {
    name: "Salons and spas",
    title: "Online visibility for salons and spas",
    description:
      "Organize your salon or spa services, prices, opening hours and location so customers, maps and search engines can find them.",
    parent: "/solutions", frequency: "monthly", priority: 0.7,
  },
  "/solutions/restaurants": {
    name: "Restaurants",
    title: "Online visibility for restaurants",
    description:
      "Publish your restaurant menu, prices, opening hours and location clearly for customers, maps, search engines and AI assistants.",
    parent: "/solutions", frequency: "monthly", priority: 0.7,
  },
  "/solutions/hotels": {
    name: "Hotels",
    title: "Online visibility for hotels",
    description:
      "Present your hotel rooms, facilities, contacts and location clearly for guests, maps, search engines and AI assistants.",
    parent: "/solutions", frequency: "monthly", priority: 0.7,
  },
  "/solutions/retail": {
    name: "Retail businesses",
    title: "Online visibility for retail businesses",
    description:
      "Show your store, products, prices, opening hours and location clearly for shoppers, maps, search engines and AI assistants.",
    parent: "/solutions", frequency: "monthly", priority: 0.7,
  },
  "/how-it-works": {
    name: "How it works",
    title: "How Vizo works",
    description:
      "See how Vizo collects your business information, organizes it, connects your website and measures your online visibility.",
    frequency: "monthly", priority: 0.6,
  },
  "/pricing": {
    name: "Pricing",
    title: "Pricing",
    description:
      "Compare Vizo plans for business profiles, websites, search and AI visibility, and see which one fits your business.",
    frequency: "monthly", priority: 0.5,
  },
  "/audit": {
    name: "Business visibility audit",
    title: "Business visibility audit",
    description:
      "Learn what a Vizo visibility audit checks: profile completeness, website reachability, structured data, content and AI readiness.",
    frequency: "monthly", priority: 0.6,
  },
  "/about": {
    name: "About Vizo",
    title: "About Vizo",
    description:
      "Vizo is a business discovery and visibility platform developed by AsyncAfrica in Kigali, Rwanda. Learn why it exists and who it supports.",
    type: "AboutPage", frequency: "monthly", priority: 0.6,
  },
  "/contact": {
    name: "Contact",
    title: "Contact Vizo",
    description:
      "Contact Vizo in Kigali, Rwanda by phone, WhatsApp or email for questions about business profiles, websites, domains and support.",
    type: "ContactPage", frequency: "monthly", priority: 0.6,
  },
  "/help": {
    name: "Help centre",
    title: "Help centre",
    description:
      "Find help with your Vizo account, business profile, Website Connect, visibility audits, plans and billing.",
    frequency: "monthly", priority: 0.5,
  },
  "/privacy": {
    name: "Privacy policy",
    title: "Privacy policy",
    description: "How Vizo collects, uses, shares and protects personal and business information, and the choices you have.",
    frequency: "yearly", priority: 0.2,
  },
  "/terms": {
    name: "Terms of service",
    title: "Terms of service",
    description: "The terms for using Vizo accounts, business profiles, websites, subscriptions and connected services.",
    frequency: "yearly", priority: 0.2,
  },
  "/cookies": {
    name: "Cookie policy",
    title: "Cookie policy",
    description: "How Vizo uses cookies and browser storage for sign-in, security and preferences, and how to control them.",
    frequency: "yearly", priority: 0.2,
  },
};

/** The domain search page only exists while domain search is switched on. */
export function indexablePaths(domainSearch: boolean): PublicPath[] {
  return (Object.keys(publicPages) as PublicPath[]).filter((path) => domainSearch || path !== "/domains");
}
