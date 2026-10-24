import { api, getApiErrorMessage } from "@/lib/api";
import type {
  BusinessExternalVisibility,
  BusinessExternalVisibilityResponse,
} from "@/types/business-external-visibility";

export async function getBusinessExternalVisibility(
  businessId: string,
): Promise<BusinessExternalVisibility> {
  const response = await api.get<BusinessExternalVisibilityResponse>(
    `/businesses/${businessId}/external-visibility`,
  );

  return response.data.data;
}

export function getBusinessExternalVisibilityError(
  error: unknown,
  fallback = "Unable to load external visibility.",
): string {
  return getApiErrorMessage(error, fallback);
}
