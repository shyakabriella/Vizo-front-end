export interface VisibilityActivityIndexNowSummary {
  total_submissions: number;
  successful_submissions: number;
  latest_status: string | null;
  latest_http_status: number | null;
  last_submitted_at: string | null;
}

export interface VisibilityActivityGoogleTrackingSummary {
  tracked_pages: number;
  tracked_offerings: number;
  last_synced_at: string | null;
}

export interface VisibilityActivitySitemapSummary {
  submitted: boolean;
  http_status: number | null;
  url: string | null;
  last_submitted_at: string | null;
}

export interface VisibilityActivitySummary {
  indexnow: VisibilityActivityIndexNowSummary;
  google_tracking: VisibilityActivityGoogleTrackingSummary;
  sitemap: VisibilityActivitySitemapSummary;
}

export interface VisibilityActivityItem {
  public_id: string;
  provider: string;
  trigger: string;
  status: string;
  http_status: number | null;
  urls: string[];
  error_message: string | null;
  attempted_at: string | null;
  completed_at: string | null;
  created_at: string | null;
}

export interface VisibilityActivityData {
  summary: VisibilityActivitySummary;
  activity: VisibilityActivityItem[];
}

export interface VisibilityActivityResponse {
  success: boolean;
  data: VisibilityActivityData;
}
