import { api, getApiErrorMessage } from "@/lib/api";

import type {
  GoogleSearchConsolePerformanceResult,
  GoogleSearchConsoleProperty,
  GoogleSearchConsoleStatus,
} from "@/types/google-search-console";

interface StatusResponse {
  success: boolean;
  data: GoogleSearchConsoleStatus;
}

interface ConnectResponse {
  success: boolean;
  data: {
    authorization_url: string;
  };
}

interface PropertiesResponse {
  success: boolean;
  data: {
    properties: GoogleSearchConsoleProperty[];
  };
}

interface SelectPropertyResponse {
  success: boolean;
  message: string;
  data: {
    site_url: string;
    permission_level: string | null;
  };
}

interface PerformanceResponse {
  success: boolean;
  data: GoogleSearchConsolePerformanceResult;
}

export async function getGoogleSearchConsoleStatus(
  businessId: string,
): Promise<GoogleSearchConsoleStatus> {
  const response = await api.get<StatusResponse>(
    `/businesses/${businessId}/google-search-console/status`,
  );

  return response.data.data;
}

export async function startGoogleSearchConsoleConnection(
  businessId: string,
): Promise<string> {
  const response = await api.post<ConnectResponse>(
    `/businesses/${businessId}/google-search-console/connect`,
  );

  return response.data.data.authorization_url;
}

export async function getGoogleSearchConsoleProperties(
  businessId: string,
): Promise<GoogleSearchConsoleProperty[]> {
  const response = await api.get<PropertiesResponse>(
    `/businesses/${businessId}/google-search-console/properties`,
  );

  return response.data.data.properties;
}

export async function selectGoogleSearchConsoleProperty(
  businessId: string,
  siteUrl: string,
): Promise<SelectPropertyResponse["data"]> {
  const response = await api.put<SelectPropertyResponse>(
    `/businesses/${businessId}/google-search-console/property`,
    {
      site_url: siteUrl,
    },
  );

  return response.data.data;
}

export async function getGoogleSearchConsolePerformance(
  businessId: string,
  days = 28,
): Promise<GoogleSearchConsolePerformanceResult> {
  const response = await api.get<PerformanceResponse>(
    `/businesses/${businessId}/google-search-console/performance`,
    {
      params: {
        days,
      },
    },
  );

  return response.data.data;
}

export function getGoogleSearchConsoleError(
  error: unknown,
  fallback = "Google Search Console request failed.",
): string {
  return getApiErrorMessage(error, fallback);
}
