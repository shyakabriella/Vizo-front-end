import { z } from "zod";

export const designOptions = {
  typography: ["modern-corporate", "elegant-editorial", "luxury-serif", "friendly-contemporary", "clean-minimal",
    "bold-commercial", "professional-institutional", "classic-business"],
  header: ["classic", "centered", "action", "overlay"],
  footer: ["minimal", "columns", "contact"],
  hero: ["image", "split", "centered", "editorial"],
  button: ["square", "rounded", "pill", "outline"],
  card: ["minimal", "bordered", "soft"],
  section: ["grid", "list", "alternating", "editorial", "featured", "grouped"],
  gallery: ["grid", "wide", "strip"],
  spacing: ["compact", "standard", "spacious"],
  width: ["narrow", "standard", "wide"],
  alignment: ["left", "center", "right"],
  fit: ["cover", "contain"],
  heading_font: ["preset", "system", "grotesk", "serif", "humanist", "condensed"],
  body_font: ["preset", "system", "grotesk", "serif", "humanist"],
  heading_weight: ["preset", "regular", "semibold", "bold"],
  body_size: ["compact", "standard", "large"],
  heading_scale: ["compact", "standard", "large"],
  line_height: ["compact", "standard", "relaxed"],
  logo_size: ["small", "standard", "large"],
  header_height: ["compact", "standard", "tall"],
  navigation_alignment: ["start", "center", "end"],
  sticky: ["off", "on"],
  hero_background: ["surface", "background"],
  hero_height: ["compact", "standard", "tall"],
  image_alignment: ["start", "end"],
  overlay: ["soft", "medium", "strong"],
  secondary_action: ["off", "contact"],
  section_background: ["plain", "surface", "alternating"],
  section_heading: ["left", "center", "right"],
  columns: ["auto", "two", "three", "four"],
  button_size: ["small", "standard", "large"],
  button_radius: ["variant", "none", "small", "large"],
  card_radius: ["variant", "none", "small", "large"],
  card_border: ["variant", "off", "on"],
  card_shadow: ["off", "soft"],
  card_padding: ["compact", "standard", "spacious"],
  card_alignment: ["left", "center", "right"],
  ratio: ["1:1", "4:3", "3:2", "16:9", "3:4"],
} as const;

const variants = Object.fromEntries(Object.entries(designOptions).map(([field, options]) => [field, z.enum(options)])) as unknown as { [K in keyof typeof designOptions]: z.ZodType<(typeof designOptions)[K][number]> };
const availableVariants = Object.fromEntries(Object.entries(designOptions).map(([field, options]) => [field, z.array(z.enum(options))])) as unknown as { [K in keyof typeof designOptions]: z.ZodType<(typeof designOptions)[K][number][]> };

export const colorKeys = ["primary", "secondary", "accent", "background", "surface", "heading", "body", "muted", "border",
  "header_background", "header_text", "button_background", "button_text", "footer_background", "footer_text"] as const;
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const safeText = (limit: number) => z.string().max(limit).regex(/^[^<>]*$/);
export const designSchema = z.strictObject({
  version: z.literal(1), ...variants, heading: safeText(100), description: safeText(280), alt: safeText(160),
  secondary_alt: safeText(160), image_id: z.string().regex(/^MED-[A-Z0-9]{10}$/).nullable(),
  secondary_image_id: z.string().regex(/^MED-[A-Z0-9]{10}$/).nullable(),
  focal_x: z.number().int().min(0).max(100), focal_y: z.number().int().min(0).max(100),
  colors: z.record(z.enum(colorKeys), hex),
});
export const designerSchema = z.object({
  revision: z.string().regex(/^[a-f0-9]{64}$/), defaults: designSchema, design: designSchema.nullable(),
  options: z.strictObject(availableVariants), builtin_presets: z.record(z.string(), designSchema),
  custom_presets: z.record(z.string(), z.object({ name: z.string().max(60), design: designSchema })),
  can_edit: z.boolean(),
});
export type Design = z.infer<typeof designSchema>;
export type DesignerData = z.infer<typeof designerSchema>;
export type DesignMutation =
  | { action: "save"; design: Design }
  | { action: "reset" }
  | { action: "create-preset"; name: string }
  | { action: "rename-preset"; preset_id: string; name: string }
  | { action: "apply-preset" | "delete-preset"; preset_id: string };

export const label = (value: string) => value.replace(/[-_]/g, " ").replace(/^./, (letter) => letter.toUpperCase());

export function contrastWarnings(design: Design) {
  function luminance(color: string) {
    const channels = color.slice(1).match(/../g)!.map((part) => parseInt(part, 16) / 255)
      .map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
    return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
  }
  const pairs = [
    ["heading", "background", 4.5], ["heading", "surface", 4.5], ["body", "background", 4.5],
    ["body", "surface", 4.5], ["muted", "background", 4.5], ["muted", "surface", 4.5],
    ["header_text", "header_background", 4.5], ["button_text", "button_background", 4.5],
    ["footer_text", "footer_background", 4.5], ["border", "background", 3], ["border", "surface", 3],
  ] as const;
  return pairs.flatMap(([foreground, background, minimum]) => {
    const first = luminance(design.colors[foreground]), second = luminance(design.colors[background]);
    const ratio = (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
    return ratio < minimum
      ? [`${label(foreground)} on ${label(background).toLowerCase()} is ${ratio.toFixed(2)}:1. Aim for ${minimum}:1 by lightening one color or darkening the other.`]
      : [];
  });
}
