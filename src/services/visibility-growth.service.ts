import { api, getApiErrorMessage } from "@/lib/api";

import type {
  VisibilityGrowthData,
  VisibilityGrowthResponse,
} from "@/types/visibility-growth";

export async function getVisibilityGrowth(
  businessId: string,
): Promise<VisibilityGrowthData> {
  const response = await api.get<VisibilityGrowthResponse>(
    `/businesses/${businessId}/visibility-growth`,
  );

  return response.data.data;
}

export function getVisibilityGrowthError(
  error: unknown,
  fallback = "Unable to load visibility growth history.",
): string {
  return getApiErrorMessage(error, fallback);
}
