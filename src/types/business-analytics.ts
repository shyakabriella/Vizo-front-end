export interface BusinessAnalyticsPeriod {
  days: number;
  from: string;
  to: string;
}

export interface BusinessAnalyticsSummary {
  total_events: number;
  script_loads: number;
  page_views: number;
  service_views: number;
  booking_clicks: number;
  phone_clicks: number;
  whatsapp_clicks: number;
  directions_clicks: number;
  unique_sessions: number;
  unique_pages: number;
  events_today: number;
}

export interface BusinessAnalyticsDaily {
  date: string;
  events: number;
}

export interface BusinessAnalyticsPage {
  page_url: string;
  page_host?: string | null;
  events: number;
}

export interface BusinessAnalyticsTrafficSource {
  source: string;
  label: string;
  sessions: number;
  percentage: number;
}

export interface BusinessAnalyticsVizoGenerated {
  sessions: number;
  page_views: number;
  service_views: number;
  booking_clicks: number;
  whatsapp_clicks: number;
  phone_clicks: number;
  directions_clicks: number;
  customer_actions: number;
}

export interface BusinessAnalyticsRecentEvent {
  event_type: string;
  page_url?: string | null;
  page_host?: string | null;
  session_id?: string | null;
  metadata?: Record<string, unknown> | null;
  occurred_at?: string | null;
}

export interface BusinessAnalyticsSuggestionAction {
  key: string;
  label: string;
}

export interface BusinessAnalyticsSuggestion {
  key: string;
  type: "opportunity" | "insight" | "improvement" | "warning";
  priority: "high" | "medium" | "low";
  title: string;
  message: string;
  recommendation: string;
  action?: BusinessAnalyticsSuggestionAction | null;
  metrics?: Record<string, number>;
}

export interface BusinessAnalytics {
  period: BusinessAnalyticsPeriod;
  summary: BusinessAnalyticsSummary;
  suggestions: BusinessAnalyticsSuggestion[];
  traffic_sources: BusinessAnalyticsTrafficSource[];
  vizo_generated: BusinessAnalyticsVizoGenerated;
  daily: BusinessAnalyticsDaily[];
  top_pages: BusinessAnalyticsPage[];
  recent_events: BusinessAnalyticsRecentEvent[];
}

export interface BusinessAnalyticsResponse {
  success: boolean;
  data: {
    analytics: BusinessAnalytics;
  };
}
