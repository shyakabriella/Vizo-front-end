import { api, getApiErrorMessage } from "@/lib/api";
import type {
  AdvertisingCampaign,
  AdvertisingCampaignList,
  CreateAdvertisingCampaignPayload,
} from "@/types/advertising";

export async function getAdvertisingCampaigns(
  businessId: string,
  filters: {
    page?: number;
    per_page?: number;
    status?: string;
  } = {},
): Promise<AdvertisingCampaignList> {
  const response = await api.get<{
    success: boolean;
    data: AdvertisingCampaignList;
  }>(`/businesses/${businessId}/advertising-campaigns`, {
    params: filters,
  });

  return response.data.data;
}

export async function getAdvertisingCampaign(
  businessId: string,
  campaignId: string,
): Promise<AdvertisingCampaign> {
  const response = await api.get<{
    success: boolean;
    data: {
      campaign: AdvertisingCampaign;
    };
  }>(`/businesses/${businessId}/advertising-campaigns/${campaignId}`);

  return response.data.data.campaign;
}

export async function createAdvertisingCampaign(
  businessId: string,
  payload: CreateAdvertisingCampaignPayload,
) {
  const response = await api.post<{
    success: boolean;
    message: string;
    data: {
      campaign: AdvertisingCampaign;
    };
  }>(`/businesses/${businessId}/advertising-campaigns`, payload);

  return response.data;
}

export async function updateAdvertisingCampaign(
  businessId: string,
  campaignId: string,
  payload: Partial<CreateAdvertisingCampaignPayload>,
) {
  const response = await api.patch<{
    success: boolean;
    message: string;
    data: {
      campaign: AdvertisingCampaign;
    };
  }>(`/businesses/${businessId}/advertising-campaigns/${campaignId}`, payload);

  return response.data;
}

export async function submitAdvertisingCampaign(
  businessId: string,
  campaignId: string,
) {
  const response = await api.post<{
    success: boolean;
    message: string;
    data: {
      campaign: AdvertisingCampaign;
      invoice: AdvertisingCampaign["invoice"];
    };
  }>(`/businesses/${businessId}/advertising-campaigns/${campaignId}/submit`);

  return response.data;
}

export async function cancelAdvertisingCampaign(
  businessId: string,
  campaignId: string,
) {
  const response = await api.post<{
    success: boolean;
    message: string;
    data: {
      campaign: AdvertisingCampaign;
    };
  }>(`/businesses/${businessId}/advertising-campaigns/${campaignId}/cancel`);

  return response.data;
}

export async function deleteAdvertisingCampaign(
  businessId: string,
  campaignId: string,
) {
  const response = await api.delete<{
    success: boolean;
    message: string;
  }>(`/businesses/${businessId}/advertising-campaigns/${campaignId}`);

  return response.data;
}

export function getAdvertisingError(
  error: unknown,
  fallback = "Unable to process the advertising request.",
): string {
  return getApiErrorMessage(error, fallback);
}
