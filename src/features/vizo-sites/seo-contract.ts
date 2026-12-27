import { z } from "zod";

export const seoPath = /^\/(?:[a-z0-9][a-z0-9-]{0,119}(?:\/[a-z0-9][a-z0-9-]{0,119}(?:~off-[a-z0-9]{10})?)?)?$/;
const plain = z.string().max(320).regex(/^[^<>\u0000-\u001f\u007f]*$/u).nullish();
export const seoFields = z.object({
  title: plain, description: plain, social_title: plain, social_description: plain,
  social_image: z.enum(["cover", "logo", "none"]).nullish(), noindex: z.boolean().optional(),
});
export const seoSettings = z.object({
  version: z.literal(1),
  defaults: z.preprocess((value) => Array.isArray(value) && value.length === 0 ? {} : value, seoFields),
  pages: z.union([z.record(z.string().regex(seoPath), seoFields), z.tuple([])]),
  search_crawlers: z.boolean().optional(),
  ai_search: z.boolean().optional(),
  ai_training: z.boolean().optional(),
});
export type SeoSettings = z.infer<typeof seoSettings>;
