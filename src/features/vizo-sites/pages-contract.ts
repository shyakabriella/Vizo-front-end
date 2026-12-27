import { z } from "zod";
import { designOptions } from "./design-contract.ts";

const id = z.ulid();
const text = (limit: number) => z.string().max(limit).regex(/^[^<>]*$/u).nullish();
const path = z.string().regex(/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/).max(101);
const offeringPath = z.string().regex(/^\/(services|products|menu|rooms|experiences|packages)\/[a-z0-9]+(?:-[a-z0-9]+)*(?:~off-[a-z0-9]{10})?$/);
const offeringId = z.string().regex(/^OFF-[A-Z0-9]{10}$/);
const https = z.string().max(512).refine((value) => {
  if (/[\s\u0000-\u001f\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
});
export const sectionSchema = z.object({
  id, type: z.string().max(50), title: text(120), text: text(3000), image_id: z.string().regex(/^MED-[A-Z0-9]{10}$/).nullish(),
  image_url: z.string().optional(), alt: text(200), target: id.nullish(), visible: z.boolean(),
});
export const pageSchema = z.object({
  id, type: z.string().max(50), title: z.string().min(1).max(100), path, required: z.boolean(),
  archived: z.boolean(), show_in_navigation: z.boolean(), description: text(500),
  seo_title: text(100), seo_description: text(180),
  appearance: z.object({ hero: z.enum(designOptions.hero), spacing: z.enum(designOptions.spacing),
    width: z.enum(designOptions.width), card: z.enum(designOptions.card), ratio: z.enum(designOptions.ratio),
    section_background: z.enum(designOptions.section_background) }).partial().optional(),
  sections: z.array(sectionSchema).max(20),
});

const leaf = z.object({ label: z.string().min(1).max(80), page_id: id.nullish(), offering_id: offeringId.nullish(),
  url: https.nullish(), visible: z.boolean().optional() });
export const menuSchema = leaf.extend({ children: z.array(leaf).max(10).optional() });

export const offeringRoutes = z.record(offeringPath, offeringId);

const state = z.object({
  schema_version: z.literal(1), mode: z.enum(["single-page", "multi-page"]),
  pages: z.array(pageSchema).max(30), header: z.array(menuSchema).max(20), footer: z.array(menuSchema).max(20),
  redirects: z.union([z.record(path, id), z.tuple([])]).optional(),
  offering_routes: offeringRoutes,
});

export const pageProjection = state.extend({ mode: z.literal("multi-page") }).refine((value) =>
  value.pages.filter((page) => page.path === "/" && page.type === "home" && !page.archived).length === 1
  && new Set(value.pages.map((page) => page.path)).size === value.pages.length);

export const pageWorkspace = state.extend({
  revision: z.string().regex(/^[a-f0-9]{64}$/), can_convert: z.boolean(), section_types: z.array(z.string()),
  appearance_options: z.record(z.string(), z.array(z.string())),
  proposed_pages: z.array(z.object({ type: z.string(), title: z.string(), path, required: z.boolean(), sections: z.array(z.string()) })),
});
export type PageWorkspace = z.infer<typeof pageWorkspace>;
export type PageProjection = z.infer<typeof pageProjection>;
export type WebsitePage = z.infer<typeof pageSchema>;
export type PageSection = z.infer<typeof sectionSchema>;
export type MenuItem = z.infer<typeof menuSchema>;

export function resolvePage(workspace: PageProjection, requested: string) {
  const page = workspace.pages.find((entry) => entry.path === requested && !entry.archived)
    ?? workspace.pages.find((entry) => !entry.archived && entry.id === Object(readRedirects(workspace))[requested]);
  if (page) return { page };
  const id = Object.hasOwn(workspace.offering_routes, requested) ? workspace.offering_routes[requested] : null;
  return id ? { id } : null;
}

function readRedirects(workspace: PageProjection) {
  const redirects = workspace.redirects;
  return redirects && !Array.isArray(redirects) ? redirects : {};
}
