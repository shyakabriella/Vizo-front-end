import { api, getApiErrorMessage } from "@/lib/api";

import type {
  GoogleVisibilityData,
  GoogleVisibilityResponse,
} from "@/types/google-visibility";

export async function getGoogleVisibility(
  businessId: string,
): Promise<GoogleVisibilityData> {
  const response = await api.get<GoogleVisibilityResponse>(
    `/businesses/${businessId}/google-visibility`,
  );

  return response.data.data;
}

export function getGoogleVisibilityError(
  error: unknown,
  fallback = "Google visibility data could not be loaded.",
): string {
  return getApiErrorMessage(error, fallback);
}
