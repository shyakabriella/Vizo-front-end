import type { TemplateKey } from "./content";

type Layout = "editorial" | "poster" | "panorama" | "catalog" | "clinic" | "institute" | "property" | "journey" | "corporate" | "classic";
type Template = { layout: Layout; offerings: "menu" | "cards" | "rows" | "products" | "rooms" | "itinerary"; tone: string };

export const templates = {
  beauty: { layout: "editorial", offerings: "rows", tone: "#fff5f1" },
  restaurant: { layout: "poster", offerings: "menu", tone: "#fff2dd" },
  hospitality: { layout: "panorama", offerings: "rooms", tone: "#f4f1e7" },
  retail: { layout: "catalog", offerings: "products", tone: "#f2f1ff" },
  healthcare: { layout: "clinic", offerings: "rows", tone: "#eaf7f6" },
  education: { layout: "institute", offerings: "cards", tone: "#edf0fa" },
  "real-estate": { layout: "property", offerings: "rooms", tone: "#eeefe9" },
  travel: { layout: "journey", offerings: "itinerary", tone: "#e9f4ed" },
  professional: { layout: "corporate", offerings: "rows", tone: "#edf4fa" },
  general: { layout: "classic", offerings: "cards", tone: "#f1f3f6" },
} satisfies Record<TemplateKey, Template>;
