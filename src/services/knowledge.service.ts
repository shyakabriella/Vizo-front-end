import axios from "axios";

import { api } from "@/lib/api";
import type {
  KnowledgeEntry,
  KnowledgeDraft,
  KnowledgeDraftInput,
  KnowledgeFieldInput,
  KnowledgeResearch,
  AnswerClassification,
  KnowledgeForm,
  KnowledgeListResponse,
  KnowledgeMessageResponse,
  KnowledgeResponse,
  KnowledgeStatus,
  KnowledgeType,
} from "@/types/knowledge";

function nullable(value: string): string | null {
  const normalized = value.trim();

  return normalized === "" ? null : normalized;
}

function payload(form: KnowledgeForm) {
  return {
    ...(form.research_urls?.length ? { metadata: { research_urls: form.research_urls } } : {}),
    type: form.type,
    category: nullable(form.category),
    title: nullable(form.title),
    question: form.type === "faq" ? nullable(form.question) : null,
    content: form.content.trim(),
    language: form.language.trim().toLowerCase(),
    source_url: nullable(form.source_url),
    is_featured: form.is_featured,
    sort_order: Number(form.sort_order || 0),
    valid_from: nullable(form.valid_from),
    valid_until: nullable(form.valid_until),
  };
}

export async function getKnowledgeEntries(
  businessId: string,
  filters: {
    search?: string;
    type?: "all" | KnowledgeType;
    status?: "all" | KnowledgeStatus;
  } = {},
): Promise<KnowledgeEntry[]> {
  const response = await api.get<KnowledgeListResponse>(
    `/businesses/${businessId}/knowledge`,
    {
      params: {
        search: filters.search?.trim() || undefined,
        type: filters.type && filters.type !== "all" ? filters.type : undefined,
        status:
          filters.status && filters.status !== "all"
            ? filters.status
            : undefined,
        per_page: 50,
      },
    },
  );

  return response.data.data.knowledge.items;
}

export async function createKnowledgeEntry(
  businessId: string,
  form: KnowledgeForm,
): Promise<KnowledgeResponse> {
  const response = await api.post<KnowledgeResponse>(
    `/businesses/${businessId}/knowledge`,
    payload(form),
  );

  return response.data;
}

export async function updateKnowledgeEntry(
  businessId: string,
  entryId: string,
  form: KnowledgeForm,
): Promise<KnowledgeResponse> {
  const response = await api.patch<KnowledgeResponse>(
    `/businesses/${businessId}/knowledge/${entryId}`,
    payload(form),
  );

  return response.data;
}

export async function updateKnowledgeStatus(
  businessId: string,
  entryId: string,
  status: KnowledgeStatus,
): Promise<KnowledgeResponse> {
  const response = await api.patch<KnowledgeResponse>(
    `/businesses/${businessId}/knowledge/${entryId}/status`,
    {
      status,
    },
  );

  return response.data;
}

export async function deleteKnowledgeEntry(
  businessId: string,
  entryId: string,
): Promise<KnowledgeMessageResponse> {
  const response = await api.delete<KnowledgeMessageResponse>(
    `/businesses/${businessId}/knowledge/${entryId}`,
  );

  return response.data;
}

export function getKnowledgeFieldErrors(
  error: unknown,
): Record<string, string> {
  if (!axios.isAxiosError(error)) {
    return {};
  }

  const errors = error.response?.data?.errors;

  if (!errors || typeof errors !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? String(messages[0] ?? "") : String(messages),
    ]),
  );
}

export function getKnowledgeError(
  error: unknown,
  fallback = "The knowledge request could not be completed.",
): string {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const errors = error.response?.data?.errors;

  if (errors && typeof errors === "object") {
    const firstMessage = Object.values(errors)
      .flat()
      .find((message) => typeof message === "string");

    if (typeof firstMessage === "string") {
      return firstMessage;
    }
  }

  if (typeof error.response?.data?.message === "string") {
    return error.response.data.message;
  }

  if (!error.response) {
    return "Unable to connect to the Vizo API.";
  }

  return fallback;
}

export async function generateKnowledgeDraft(
  businessId: string,
  input: KnowledgeDraftInput,
  signal: AbortSignal,
) {
  const { data } = await api.post<{
    success: boolean;
    data: { draft: KnowledgeDraft; requires_review: true };
  }>(`/businesses/${businessId}/knowledge/generate`, input, { signal });
  const result = data.data?.draft;
  if (!data.success || !data.data?.requires_review || result?.status !== "draft" ||
      result.type !== input.type || result.language !== input.language ||
      !result.content || !result.category || !result.title ||
      (input.type === "faq" && !result.question)) {
    throw new Error("Could not read the draft. Retry or continue manually.");
  }
  return result;
}

export async function generateKnowledgeField(
  businessId: string,
  entryId: string | undefined,
  input: KnowledgeFieldInput,
  signal: AbortSignal,
) {
  const path = entryId ? `/${encodeURIComponent(entryId)}` : "";
  const { data } = await api.post<{
    success: boolean;
    data: {
      field: Record<string, string>;
      research?: KnowledgeResearch;
      requires_review: boolean;
      type?: string;
      category?: string;
      language?: string;
    };
  }>(`/businesses/${businessId}/knowledge${path}/generate-field`, input, { signal, timeout: input.web ? 58000 : 30000 });
  const result = data.data?.field;
  const text = result?.[input.mode];
  if (!data.success || data.data?.requires_review !== true || !result ||
      Object.keys(result).length !== 1 || typeof text !== "string" ||
      !text.trim() || text.length > (input.mode === "title" ? 255 : 2000)) {
    throw new Error("Unable to read this suggestion. Your text is unchanged.");
  }
  let classification: AnswerClassification | undefined;
  if (input.classify) {
    const { type, category, language } = data.data;
    if (type !== "faq" || language !== input.language || typeof category !== "string" ||
        !category.trim() || category.length > 60) {
      throw new Error("Unable to classify this answer. Your form is unchanged.");
    }
    classification = { type, category, language, research: data.data.research };
  }
  return { text, classification };
}

export function missingAnswerInformation(error: unknown): string | undefined {
  if (!axios.isAxiosError(error) || error.response?.status !== 422) return;
  const missing = error.response.data?.data?.missing_information?.[0];
  if (typeof missing === "string" && missing.length <= 200) return missing;
}

export function researchFromError(error: unknown): KnowledgeResearch | undefined {
  return axios.isAxiosError(error) ? error.response?.data?.data?.research : undefined;
}
