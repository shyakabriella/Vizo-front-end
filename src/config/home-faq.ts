import { place, vizo } from "./vizo.ts";

export type Faq = { question: string; answer: string };

/**
 * Homepage questions. The page and the FAQPage structured data both use this list.
 * Answers must describe what works today. Update the booking answer when public booking opens.
 */
export function homeFaq(domainSales: boolean): Faq[] {
  return [
    { question: "What is Vizo?", answer: `${vizo.description} It is developed by AsyncAfrica in ${place}.` },
    {
      question: "How does Vizo help businesses find customers?",
      answer:
        "Vizo keeps your services, prices, opening hours, contacts and location in one profile. You can publish that profile in the Vizo business directory and on a website, in a format that customers, search engines and AI assistants can read.",
    },
    {
      question: "How can I register my business on Vizo?",
      answer:
        "Create a Vizo account, add your business name and type, then add your services, opening hours, contacts and photos. When your information is ready, publish your profile from your dashboard.",
    },
    {
      question: "Can customers discover businesses near them?",
      answer:
        "Customers can browse the public Vizo directory, see the area of each business and open its profile for the address, opening hours and contacts. The directory does not detect a visitor's location or sort businesses by distance yet.",
    },
    {
      question: "Can Vizo provide my business with a website?",
      answer:
        "Yes. Vizo Sites builds a website from your business profile. You choose a design, change the pages, photos and colours, and check a preview. Vizo reviews the website before it goes live.",
    },
    {
      question: "Can customers book services through Vizo?",
      answer:
        "Online booking is not open to the public yet. Today, customers can use the phone, WhatsApp or website details that a business shows on its Vizo profile to arrange a booking directly.",
    },
    {
      question: "Can customers order products through Vizo?",
      answer:
        "Yes, from supported businesses such as restaurants. Ordering is switched on for each business after its Vizo website is approved. Vizo does not collect the payment for these orders. The business arranges it with the customer.",
    },
    {
      question: "How does Vizo help improve business visibility?",
      answer:
        "Vizo checks how complete and readable your business information is, shows what needs attention, and publishes structured data that search engines and AI assistants can understand. Vizo cannot guarantee a ranking or a recommendation.",
    },
    {
      question: "What is a Vizo website consultation?",
      answer:
        "It is a review of a business website by the Vizo team. It checks public signals such as page titles, structured data, contact links and sitemaps, then gives a score and a list of improvements. Contact Vizo to ask for one.",
    },
    {
      question: "Can I register a domain through Vizo?",
      answer: domainSales
        ? "Yes. Search for a name, see the price in Rwandan francs and order it from your Vizo account. The Vizo team registers the domain within 24 hours after your payment is confirmed. If the name cannot be registered, you get your money back."
        : "Online domain registration is not open yet. Contact Vizo and the team will tell you what is available.",
    },
    {
      question: "Can I use Vizo if my business does not already have a website?",
      answer:
        "Yes. You can start with a business profile only and add a Vizo website later. If you already have a website, you can keep it and use Website Connect.",
    },
    {
      question: "How can I contact Vizo support?",
      answer: `Call or send a WhatsApp message to ${vizo.phone.label}, or email ${vizo.email}. The team is available Monday to Friday, 8:00 AM to 5:00 PM, Central Africa Time.`,
    },
  ];
}
