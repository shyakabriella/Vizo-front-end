import type { Customization } from "./customization-contract";
import axios from "axios";
import {
  compositionSchema,
  selectedCompositionSchema,
  type CompositionOption,
} from "./composition-contract";
import { z } from "zod";
import { api } from "@/lib/api";
import { contentSchema, status } from "./content";
import { designerSchema, type DesignMutation } from "./design-contract";

import { pageWorkspace, type PageWorkspace } from "./pages-contract";

const strings = z.array(z.string());
const optionalString = z.string().nullish();
const settings = z.object({ logo_media_id: optionalString, cover_media_id: optionalString, gallery_media_ids: strings.optional() }).nullish();
const theme = z.object({ primary_color: optionalString, secondary_color: optionalString }).nullish();
export const website = z.object({ public_id: z.string(), business_public_id: z.string(), business_name: z.string(),
  slug: z.string(), status, template_key: z.string(), template_name: z.string(), publicly_accessible: z.boolean(),
  website_settings: settings, theme_settings: theme });
const navigation = z.object({ can_edit: z.boolean(), available_sections: strings, required_sections: strings, navigation: strings, primary_action: z.string() });
const templateId = z.object({ key: z.string(), name: z.string() });
const templateList = z.object({ recommended_template_key: optionalString,
  templates: z.array(templateId.extend({ content_impact: z.object({ supported_offerings: z.number(), excluded_offerings: z.number() }) })) });
const ownerActions = ["submit", "withdraw", "pause", "resume", "reopen"] as const;
const administratorActions = ["approve", "reject", "suspend", "restore"] as const;
export type OwnerAction = typeof ownerActions[number];
export type AdminAction = typeof administratorActions[number];
const action = z.object({ requirements_met: z.boolean(), blockers: strings, endpoint_enabled: z.boolean() });
const ownerPublication = z.object({ launch_enabled: z.boolean(), can_view_history: z.boolean(), owner_actions: z.array(action.extend({ action: z.enum(ownerActions) })),
  submitted_revision_public_id: optionalString, approved_revision_public_id: optionalString });
const readinessCheck = z.object({ key: z.string(), label: z.string(), message: optionalString,
  passed: z.boolean().nullable().optional(), importance: z.string().optional() });
export type PublicationCheck = z.infer<typeof readinessCheck>;
const readiness = z.object({ submission_blockers: z.array(readinessCheck), publication_blockers: z.array(readinessCheck),
  recommendations: z.array(readinessCheck), checks: z.array(readinessCheck) });
const history = z.object({ public_id: z.string(), revision_public_id: optionalString, reason: optionalString,
  actor_type: z.string(), action: z.string(), to_status: status, created_at: optionalString });
const pagination = z.object({ current_page: z.number(), last_page: z.number(), total: z.number() });
const historyResponse = z.object({ history: z.array(history), pagination });
const revision = z.object({ public_id: z.string(), version_number: z.number(), schema_version: z.number(), integrity_valid: z.boolean(),
  current_content_changed: z.boolean().nullable(), content_hash: z.string(), submitted_at: optionalString, snapshot: contentSchema.nullable() });
const adminPreview = z.object({ preview: contentSchema.nullable(), current_editable_preview: contentSchema,
  submitted_revision: revision.nullable(), approved_revision: revision.nullable() });
const adminDetails = z.object({ website, business: z.object({ name: z.string(), public_id: z.string(),
  status: z.string(), suspended: z.boolean() }), publication: z.object({ launch_enabled: z.boolean(),
  administrator_actions: z.array(action.extend({ action: z.enum(administratorActions), requires_reason: z.boolean(), blocking_requirements: z.array(readinessCheck).optional() })) }),
  submitted_revision: revision.nullable(), approved_revision: revision.nullable() });
const list = z.object({ websites: z.array(z.object({ public_id: z.string(), business_name: z.string(), status, slug: z.string(),
  template_key: z.string() })), pagination, launch_enabled: z.boolean() });
export type Revision = z.infer<typeof revision>;

export function errorMessage(error: unknown) {
  if (error instanceof z.ZodError) return "The server returned unsupported or invalid website data.";
  if (!axios.isAxiosError(error)) return "The website request could not be completed.";
  switch (error.response?.status) {
    case 401: return "Your session has expired. Sign in again.";
    case 403: return "Your account cannot access this website or perform this action.";
    case 404: return "This website or resource was not found.";
    case 409: return "The website or revision changed. Refresh and review the current state before trying again.";
    case 422: {
      const validation = z.object({ errors: z.record(z.string(), strings) }).safeParse(error.response?.data);
      return validation.success ? Object.values(validation.data.errors).flat().join(" ") || "Check the submitted values."
        : "Check the submitted values.";
    }
    case 429: return "Too many requests. Wait a minute before trying again.";
    case 503: return "Hosted website publication is currently unavailable.";
    default: return error.response ? "The website service returned an unexpected response." : "The website service could not be reached.";
  }
}

export function publicationActionErrors(error: unknown): string[] {
  if (axios.isAxiosError(error)) {
    const details = z.object({ message: z.string().max(1000).optional(), errors: z.record(z.string(), strings).optional() })
      .safeParse(error.response?.data);
    if (details.success) {
      const messages = Object.values(details.data.errors ?? {}).flat();
      if (messages.length) return [...new Set(messages)];
      if ([403, 409, 422, 503].includes(error.response?.status ?? 0) && details.data.message) return [details.data.message];
    }
  }

  return [errorMessage(error)];
}

async function request<T extends z.ZodType>(schema: T, path: string, method = "GET", data?: unknown, signal?: AbortSignal): Promise<z.output<T>> {
  const response = await api.request<unknown>({ url: path, method, data, signal });
  const envelope = z.object({ success: z.literal(true), data: z.unknown() }).parse(response.data);
  return schema.parse(envelope.data);
}

const owner = (business: string) => `/businesses/${encodeURIComponent(business)}/website`;
const admin = (site: string) => `/admin/websites/${encodeURIComponent(site)}`;
const websiteResponse = z.object({ website });
const readinessResponse = z.object({ readiness });
const actionsResponse = z.object({ website_status: status });
export const siteApi = {
  selectedComposition: (id: string, signal?: AbortSignal) =>
    request(
      selectedCompositionSchema,
      `${owner(id)}/composition/selected`,
      "GET",
      undefined,
      signal
    ),

  saveComposition: (
    id: string,
    revision: string,
    option: CompositionOption,
    customization?: Customization
  ) =>
    request(
      selectedCompositionSchema,
      `${owner(id)}/composition/selected`,
      "PATCH",
      { revision, option, customization }
    ),

  generateComposition: (id: string) =>
    request(
      compositionSchema,
      `${owner(id)}/composition/generate`,
      "POST",
      {}
    ),
  pages: (id: string, signal?: AbortSignal) =>
    request(pageWorkspace, `${owner(id)}/pages`, "GET", undefined, signal),
  convertPages: (id: string, revision: string, mode: PageWorkspace["mode"]) =>
    request(pageWorkspace, `${owner(id)}/pages/mode`, "PATCH", { revision, mode, confirmed: true }),
  savePages: (id: string, workspace: Pick<PageWorkspace, "revision" | "pages" | "header" | "footer">) =>
    request(pageWorkspace, `${owner(id)}/pages`, "PATCH", workspace),
  media: async (path: string, signal: AbortSignal) => {
    if (!/^\/businesses\/[A-Za-z0-9-]+\/website\/media\/(?:current|[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26})\/[A-Z0-9-]{10,30}$/.test(path)) {
      throw new Error("Invalid website media path.");
    }
    const response = await api.get<Blob>(path, { responseType: "blob", signal, headers: { Accept: "image/webp" } });
    if (response.data.type !== "image/webp" || response.data.size < 1 || response.data.size > 2_000_000) {
      throw new Error("Invalid website image.");
    }
    return response.data;
  },
  design: (id: string, signal?: AbortSignal) =>
    request(designerSchema, `${owner(id)}/design`, "GET", undefined, signal),
  updateDesign: (id: string, revision: string, mutation: DesignMutation) =>
    request(designerSchema, `${owner(id)}/design`, "PATCH", { revision, ...mutation }),

  overview: (id: string, signal?: AbortSignal) => request(websiteResponse, owner(id), "GET", undefined, signal),
  preview: async (id: string, signal?: AbortSignal) => {
    const value = await request(contentSchema, `${owner(id)}/preview`, "GET", undefined, signal);
    if (value.business.public_id !== id || value.preview !== true) throw new Error("Unexpected preview identity.");
    return value;
  },
  templates: (id: string, signal?: AbortSignal) => request(templateList, `${owner(id)}/templates`, "GET", undefined, signal),
  navigation: (id: string, signal?: AbortSignal) => request(navigation, `${owner(id)}/navigation`, "GET", undefined, signal),
  updateTemplate: (id: string, key: string, acknowledge: boolean) => request(websiteResponse, `${owner(id)}/template`, "PATCH", {
    template_key: key, acknowledge_content_exclusions: acknowledge }),
  updateTheme: (id: string, primary: string, secondary: string) => request(websiteResponse, `${owner(id)}/theme`, "PATCH", {
    primary_color: primary, secondary_color: secondary }),
  updateBranding: (id: string, logo: string | null, cover: string | null) => request(websiteResponse, `${owner(id)}/branding`, "PATCH", {
    logo_media_id: logo, cover_media_id: cover }),
  updateGallery: (id: string, ids: string[]) => request(websiteResponse, `${owner(id)}/gallery`, "PATCH", { gallery_media_ids: ids }),
  updateNavigation: (id: string, links: string[], primary: string) => request(websiteResponse, `${owner(id)}/navigation`, "PATCH", {
    navigation: links, primary_action: primary }),
  resetNavigation: (id: string) => request(websiteResponse, `${owner(id)}/navigation/reset`, "POST", {}),
  readiness: (id: string, signal?: AbortSignal) => request(readinessResponse, `${owner(id)}/readiness`, "GET", undefined, signal),
  publication: (id: string, signal?: AbortSignal) => request(z.object({ publication: ownerPublication }), `${owner(id)}/publication`, "GET", undefined, signal),
  revisions: (id: string, signal?: AbortSignal) => request(z.object({ website_public_id: z.string(),
    submitted_revision: revision.nullable(), approved_revision: revision.nullable() }), `${owner(id)}/publication/revisions`, "GET", undefined, signal),
  history: (id: string, page: number, signal?: AbortSignal) => request(historyResponse, `${owner(id)}/publication/history?page=${page}`, "GET", undefined, signal),
  ownerAction: (id: string, name: OwnerAction) => request(actionsResponse, `${owner(id)}/publication/${name}`, "POST", {}),
  adminList: (params: URLSearchParams, signal?: AbortSignal) => request(list, `/admin/websites?${params}`, "GET", undefined, signal),
  adminDetail: (id: string, signal?: AbortSignal) => request(adminDetails, admin(id), "GET", undefined, signal),
  adminPreview: (id: string, signal?: AbortSignal) => request(adminPreview, `${admin(id)}/preview`, "GET", undefined, signal),
  adminReadiness: (id: string, signal?: AbortSignal) => request(readinessResponse, `${admin(id)}/readiness`, "GET", undefined, signal),
  adminHistory: (id: string, page: number, signal?: AbortSignal) => request(historyResponse, `${admin(id)}/history?page=${page}`, "GET", undefined, signal),
  adminAction: (id: string, name: AdminAction, payload: { reason?: string; revision_public_id?: string }) =>
    request(actionsResponse, `${admin(id)}/${name}`, "POST", payload),
};
