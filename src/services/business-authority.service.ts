import { api, getApiErrorMessage } from "@/lib/api";
import type {
  BusinessAuthority,
  BusinessAuthorityResponse,
  BusinessDiscoverabilityGrowth,
  BusinessDiscoverabilityGrowthResponse,
  BusinessExternalAuthority,
  BusinessExternalAuthorityResponse,
  CitationDiscoveryQueueResponse,
  CitationDiscoveryStatus,
  CitationDiscoveryStatusResponse,
} from "@/types/business-authority";

export async function getBusinessAuthority(
  businessId: string,
): Promise<BusinessAuthority> {
  const response = await api.get<BusinessAuthorityResponse>(
    `/businesses/${businessId}/authority`,
  );

  return response.data.data;
}

export async function getBusinessExternalAuthority(
  businessId: string,
): Promise<BusinessExternalAuthority> {
  const response = await api.get<BusinessExternalAuthorityResponse>(
    `/businesses/${businessId}/external-authority`,
  );

  return response.data.data;
}

export async function getBusinessDiscoverabilityGrowth(
  businessId: string,
): Promise<BusinessDiscoverabilityGrowth> {
  const response = await api.get<BusinessDiscoverabilityGrowthResponse>(
    `/businesses/${businessId}/discoverability-growth`,
  );

  return response.data.data;
}

export async function getCitationDiscoveryStatus(
  businessId: string,
): Promise<CitationDiscoveryStatus> {
  const response = await api.get<CitationDiscoveryStatusResponse>(
    `/businesses/${businessId}/citations/discovery-status`,
  );

  return response.data.data;
}

export async function queueCitationDiscovery(
  businessId: string,
): Promise<CitationDiscoveryQueueResponse> {
  const response = await api.post<CitationDiscoveryQueueResponse>(
    `/businesses/${businessId}/citations/discover`,
  );

  return response.data;
}

export function getBusinessAuthorityError(
  error: unknown,
  fallback = "Unable to load business authority.",
): string {
  return getApiErrorMessage(error, fallback);
}
