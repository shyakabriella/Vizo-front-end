import { api, getApiErrorMessage } from "@/lib/api";
import type {
  AdvertisingCampaign,
  AdvertisingCampaignList,
  AdvertisingMetricPayload,
} from "@/types/advertising";

export async function getAdminAdvertisingCampaigns(
  filters: {
    page?: number;
    per_page?: number;
    search?: string;
    status?: string;
    platform?: string;
    business_id?: string;
  } = {},
): Promise<AdvertisingCampaignList> {
  const response = await api.get<{
    success: boolean;
    data: AdvertisingCampaignList;
  }>("/admin/advertising-campaigns", {
    params: filters,
  });

  return response.data.data;
}

export async function getAdminAdvertisingCampaign(
  campaignId: string,
): Promise<AdvertisingCampaign> {
  const response = await api.get<{
    success: boolean;
    data: {
      campaign: AdvertisingCampaign;
    };
  }>(`/admin/advertising-campaigns/${campaignId}`);

  return response.data.data.campaign;
}

async function campaignAction(
  campaignId: string,
  action: string,
  payload: Record<string, unknown> = {},
) {
  const response = await api.patch<{
    success: boolean;
    message: string;
    data: {
      campaign: AdvertisingCampaign;
    };
  }>(`/admin/advertising-campaigns/${campaignId}/${action}`, payload);

  return response.data;
}

export function saveAdminAdvertisingCampaignControls(
  campaignId: string,
  payload: {
    note?: string;
    external_campaign_id?: string;
    scheduled_at?: string;
  },
) {
  return campaignAction(campaignId, "controls", payload);
}

export function approveAdminAdvertisingCampaign(
  campaignId: string,
  payload: {
    note?: string;
    external_campaign_id?: string;
  },
) {
  return campaignAction(campaignId, "approve", payload);
}

export function rejectAdminAdvertisingCampaign(
  campaignId: string,
  reason: string,
) {
  return campaignAction(campaignId, "reject", { reason });
}

export function scheduleAdminAdvertisingCampaign(
  campaignId: string,
  payload: {
    scheduled_at: string;
    external_campaign_id?: string;
    note?: string;
  },
) {
  return campaignAction(campaignId, "schedule", payload);
}

export function startAdminAdvertisingCampaign(
  campaignId: string,
  payload: {
    external_campaign_id?: string;
    note?: string;
  } = {},
) {
  return campaignAction(campaignId, "start", payload);
}

export function pauseAdminAdvertisingCampaign(
  campaignId: string,
  reason?: string,
) {
  return campaignAction(campaignId, "pause", { reason });
}

export function completeAdminAdvertisingCampaign(
  campaignId: string,
  note?: string,
) {
  return campaignAction(campaignId, "complete", { note });
}

export async function saveAdminAdvertisingMetrics(
  campaignId: string,
  payload: AdvertisingMetricPayload,
) {
  const response = await api.put<{
    success: boolean;
    message: string;
  }>(`/admin/advertising-campaigns/${campaignId}/metrics`, payload);

  return response.data;
}

export function getAdminAdvertisingError(
  error: unknown,
  fallback = "Unable to process the advertising campaign.",
): string {
  return getApiErrorMessage(error, fallback);
}
