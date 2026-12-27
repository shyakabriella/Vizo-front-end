import { z } from "zod";
import { productLayoutSchema } from "./product-layout";

export const professionalSections = [
  "menu",
  "about",
  "services",
  "gallery",
  "faq",
] as const;

export type ProfessionalSection =
  typeof professionalSections[number];

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

const plain = (limit: number) =>
  z.string().max(limit).regex(/^[^<>]*$/);

export const customizationSchema = z.strictObject({
  product_layout: productLayoutSchema.optional(),

  heading: plain(100),
  description: plain(280),
  about: plain(2000),
  primary: hex.nullable(),
  background: hex.nullable(),
  foreground: hex.nullable(),

  hero_image_id: z.string()
    .regex(/^(MED|OFF)-[A-Z0-9]{10}$/)
    .nullable(),

  sections: z.array(z.enum(professionalSections))
    .max(5)
    .nullable(),
});

export type Customization =
  z.infer<typeof customizationSchema>;

export const defaultCustomization: Customization = {
  heading: "",
  description: "",
  about: "",
  primary: null,
  background: null,
  foreground: null,
  hero_image_id: null,
  sections: null,
};

export const sectionOrders: Record<
  string,
  ProfessionalSection[]
> = {
  "cafe-modern": [
    "menu", "about", "services", "gallery", "faq"
  ],

  "food-express": [
    "menu", "services", "about", "faq", "gallery"
  ],

  "elegant-dining": [
    "about", "menu", "gallery", "services", "faq"
  ],

  "urban-cafe": [
    "menu", "gallery", "about", "services", "faq"
  ],

  "minimal-cafe": [
    "menu", "about", "gallery", "services", "faq"
  ],

  "catering-pro": [
    "services", "about", "gallery", "menu", "faq"
  ],
};
