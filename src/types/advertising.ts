export type AdvertisingCampaignStatus =
  | "draft"
  | "submitted"
  | "payment_pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "scheduled"
  | "active"
  | "paused"
  | "completed"
  | "cancelled";

export type AdvertisingPlatform =
  "facebook" | "instagram" | "google" | "tiktok";

export type AdvertisingObjective =
  | "brand_awareness"
  | "website_visits"
  | "whatsapp_messages"
  | "phone_calls"
  | "bookings"
  | "lead_generation"
  | "service_promotion";

export interface AdvertisingMedia {
  public_id: string;
  name: string;
  type: string;
  url: string;
  is_primary: boolean;
}

export interface AdvertisingInvoice {
  public_id: string;
  invoice_number: string;
  status: string;
  total: string;
  amount_paid?: string;
  amount_due: string;
  currency?: string;
  due_at?: string | null;
}

export interface AdvertisingMetric {
  id: number;
  metric_date: string;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  bookings: number;
  phone_calls: number;
  whatsapp_messages: number;
  amount_spent: string;
  currency: string;
  metadata?: Record<string, unknown> | null;
}

export interface AdvertisingHistory {
  id: number;
  from_status: string | null;
  to_status: string;
  note: string | null;
  created_at: string;
  changed_by?: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export interface AdvertisingCampaign {
  public_id: string;
  name: string;
  objective: AdvertisingObjective;
  platforms: AdvertisingPlatform[];
  status: AdvertisingCampaignStatus;
  short_description: string;
  ad_copy?: string | null;
  headline: string | null;
  call_to_action: string | null;
  destination_url: string | null;
  target_locations: string[];
  target_audience?: {
    minimum_age?: number;
    maximum_age?: number;
    gender?: string;
    interests?: string[];
  } | null;
  advertising_budget: string;
  management_fee: string;
  total_amount: string;
  currency: string;
  requested_start_date: string;
  requested_end_date: string;
  submitted_at: string | null;
  reviewed_at?: string | null;
  approved_at?: string | null;
  scheduled_at?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  review_note: string | null;
  external_campaign_id?: string | null;
  business?: {
    public_id: string;
    name: string;
    owner_name?: string | null;
    owner_email?: string | null;
  } | null;
  invoice: AdvertisingInvoice | null;
  media: AdvertisingMedia[];
  histories?: AdvertisingHistory[];
  metrics?: AdvertisingMetric[];
  created_at: string;
  updated_at: string;
}

export interface AdvertisingPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface AdvertisingCampaignList {
  campaigns: AdvertisingCampaign[];
  pagination: AdvertisingPagination;
}

export interface CreateAdvertisingCampaignPayload {
  name: string;
  objective: AdvertisingObjective;
  platforms: AdvertisingPlatform[];
  short_description: string;
  ad_copy?: string;
  headline?: string;
  call_to_action?: string;
  destination_url?: string;
  target_locations: string[];
  target_audience?: {
    minimum_age?: number;
    maximum_age?: number;
    gender?: string;
    interests?: string[];
  };
  advertising_budget: number;
  requested_start_date: string;
  requested_end_date: string;
  media_ids: string[];
}

export interface AdvertisingMetricPayload {
  metric_date: string;
  impressions: number;
  reach: number;
  clicks: number;
  leads?: number;
  bookings?: number;
  phone_calls?: number;
  whatsapp_messages?: number;
  amount_spent: number;
  metadata?: Record<string, unknown>;
}
