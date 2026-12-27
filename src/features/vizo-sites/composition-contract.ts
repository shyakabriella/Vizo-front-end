import { z } from "zod";
import { customizationSchema } from "./customization-contract";

export const compositionDesignIds = [
  "cafe-modern",
  "food-express",
  "elegant-dining",
  "urban-cafe",
  "minimal-cafe",
  "catering-pro",
] as const;

export const compositionHeroIds = [
  "fullscreen-slider",
  "promotional-carousel",
  "cinematic",
  "bento-grid",
  "parallax",
  "centered-creative",
  "product-showcase",
] as const;

export const compositionOptionSchema = z.strictObject({
  design_id: z.enum(compositionDesignIds),

  hero_id: z.enum(compositionHeroIds),

  featured_offering_ids: z.array(
    z.string().min(1).max(100)
  ).max(6),
});

export const compositionSchema = z.strictObject({
  version: z.literal(1),

  source: z.enum(["ai", "fallback"]),

  provider: z.literal("gemini").nullable(),

  business_public_id: z.string(),

  website_public_id: z.string(),

  options: z.array(compositionOptionSchema)
    .length(3)
    .refine(
      items => new Set(
        items.map(item => item.design_id)
      ).size === 3,
      "Duplicate website designs"
    ),
}).refine(
  value => value.source === "ai"
    ? value.provider === "gemini"
    : value.provider === null,
  "Invalid generation source"
);

export type CompositionResult =
  z.infer<typeof compositionSchema>;

export type CompositionOption =
  z.infer<typeof compositionOptionSchema>;

export const selectedCompositionSchema = z.strictObject({
  version: z.literal(1),

  business_public_id: z.string(),

  website_public_id: z.string(),

  revision: z.string().regex(/^[a-f0-9]{64}$/),

  saved: z.strictObject({
    version: z.literal(1),

    option: compositionOptionSchema,

    saved_at: z.string(),
    customization: customizationSchema.optional(),
  }).nullable(),

  allowed_heroes: z.array(
    z.enum(compositionHeroIds)
  ),

  allowed_offering_ids: z.array(z.string()).optional(),

  warnings: z.array(z.string()),

  can_edit: z.boolean(),
});

export type SelectedComposition =
  z.infer<typeof selectedCompositionSchema>;
