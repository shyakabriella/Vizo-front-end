export type VisibilityGrowthTrend =
  "baseline_only" | "improving" | "declining" | "stable";

export type VisibilityMetricStatus =
  "improved" | "declined" | "unchanged" | "new_measurement" | "unavailable";

export interface VisibilityGrowthMetrics {
  relevance: number | null;
  search_intent_relevance: number | null;
  location_confidence: number | null;
  external_prominence: number | null;

  verified_authority_score?: number | null;
  verified_authority_citations?: number | null;
  external_presence_candidates?: number | null;
  business_website_impressions?: number | null;
  business_website_clicks?: number | null;

  google_impressions: number | null;
  google_clicks: number | null;

  google_total_impressions: number | null;
  google_total_clicks: number | null;
  google_pages_measured: number | null;
  google_pages_with_impressions: number | null;
  google_page_coverage_percent: number | null;

  gemini_native_score: number | null;
  gemini_search_score: number | null;
  openai_score: number | null;
  tavily_score: number | null;

  visible_queries: number | null;
  ai_mentioned_queries: number | null;
  google_visible_queries: number | null;
  visibility_gaps: number | null;

  growth_actions: number | null;
}

export interface VisibilityProviderPoint {
  status: string | null;
  score: number | null;
  requested_queries?: number | null;
  successful_checks: number | null;
  failed_checks: number | null;
  mentioned_queries: number | null;
  cited_queries: number | null;
  quota_limited: boolean;
}

export interface VisibilityGrowthCycle {
  cycle_id: string;
  status: string;
  trigger: string;
  measured_at: string | null;

  metrics: VisibilityGrowthMetrics;

  providers: {
    gemini_native: VisibilityProviderPoint | null;
    gemini_google_search: VisibilityProviderPoint | null;
    openai_web_search: VisibilityProviderPoint | null;
    tavily_web_search: VisibilityProviderPoint | null;
  };

  warnings: Record<string, string>;
  error_keys: string[];
}

export interface VisibilityMetricChange {
  previous: number | null;
  latest: number | null;
  change: number | null;
  status: VisibilityMetricStatus;
}

export interface VisibilityGrowthChanges {
  trend: Exclude<VisibilityGrowthTrend, "baseline_only">;

  summary: {
    improved: number;
    declined: number;
    unchanged: number;
    new_measurements: number;
  };

  metrics: Record<string, VisibilityMetricChange>;
}

export interface VisibilityGrowthData {
  business: {
    id: string;
    name: string;
    slug: string;
  };

  cycle_count: number;
  historical_cycle_count: number;

  has_history: boolean;
  has_recent_cycles: boolean;
  has_comparison: boolean;

  comparison_basis: string;

  trend: VisibilityGrowthTrend;

  current: VisibilityGrowthCycle | null;
  current_recommended_actions?: { title: string; description: string | null; priority: string | null }[] | null;

  baseline?: VisibilityGrowthCycle | null;

  latest: VisibilityGrowthCycle | null;
  previous: VisibilityGrowthCycle | null;

  changes: VisibilityGrowthChanges | null;

  history: VisibilityGrowthCycle[];
  recent_cycles: VisibilityGrowthCycle[];

  note: string;
}

export interface VisibilityGrowthResponse {
  success: boolean;
  data: VisibilityGrowthData;
}
