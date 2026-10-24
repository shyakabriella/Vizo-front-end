import { api, getApiErrorMessage } from "@/lib/api";

import type {
  VisibilityActivityData,
  VisibilityActivityResponse,
} from "@/types/visibility-activity";

export async function getVisibilityActivity(
  businessId: string,
): Promise<VisibilityActivityData> {
  const response = await api.get<VisibilityActivityResponse>(
    `/businesses/${businessId}/visibility-activity`,
  );

  return response.data.data;
}

export function getVisibilityActivityError(
  error: unknown,
  fallback = "Visibility activity could not be loaded.",
): string {
  return getApiErrorMessage(error, fallback);
}
