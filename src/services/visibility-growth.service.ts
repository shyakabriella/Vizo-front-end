import { api, getApiErrorMessage } from "@/lib/api";

import type {
  VisibilityGrowthData,
  VisibilityGrowthResponse,
} from "@/types/visibility-growth";

export async function getVisibilityGrowth(
  businessId: string,
  options?: { limit: number; signal: AbortSignal },
): Promise<VisibilityGrowthData> {
  const response = await api.get<VisibilityGrowthResponse>(
    `/businesses/${encodeURIComponent(businessId)}/visibility-growth`,
    { params: options && { limit: options.limit }, signal: options?.signal },
  );

  return response.data.data;
}

export function getVisibilityGrowthError(
  error: unknown,
  fallback = "Unable to load visibility growth history.",
): string {
  return getApiErrorMessage(error, fallback);
}
