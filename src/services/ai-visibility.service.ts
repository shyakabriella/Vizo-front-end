import { api, getApiErrorMessage } from "@/lib/api";

import type {
  AiVisibilityData,
  AiVisibilityResponse,
} from "@/types/ai-visibility";

export async function getAiVisibility(
  businessId: string,
): Promise<AiVisibilityData> {
  const response = await api.get<AiVisibilityResponse>(
    `/businesses/${businessId}/ai-visibility`,
  );

  return response.data.data;
}

export function getAiVisibilityError(
  error: unknown,
  fallback = "AI visibility data could not be loaded.",
): string {
  return getApiErrorMessage(error, fallback);
}
