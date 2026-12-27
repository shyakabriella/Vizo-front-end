export interface AiVisibilityQuery {
  id: string;
  query: string;
  intent: string | null;
  source: string;
  sort_order: number;
}

export interface AiVisibilityCheck {
  id: string;
  query: string;
  business_mentioned: boolean;
  website_cited: boolean;
  vizo_page_cited: boolean;
  business_name_found: string | null;
  response_summary: string | null;
  sources: Array<{
    url: string;
    title?: string | null;
  }>;
  checked_at: string | null;
}

export interface AiVisibilityRun {
  id: string;
  provider: string;
  provider_label: string;
  mode: string;
  model: string | null;
  status: string;
  display_status: string;
  score: number | null;
  score_method: string | null;
  requested_queries: number;
  successful_checks: number;
  failed_checks: number;
  remaining_queries: number;
  mentioned_queries: number;
  cited_queries: number;
  mention_rate: number;
  citation_rate: number;
  vizo_cited_queries: number;
  quota_limited: boolean;
  last_error: string | null;
  started_at: string | null;
  completed_at: string | null;
  checks?: AiVisibilityCheck[];
}

export interface AiVisibilityProviderSummary {
  available: boolean;
  status: string;
  run: AiVisibilityRun | null;
}

export interface AiVisibilityData {
  business: {
    id: string;
    name: string;
    slug: string;
  };

  queries: {
    total: number;
    items: AiVisibilityQuery[];
  };

  providers: {
    gemini_native: AiVisibilityProviderSummary;
    gemini_google_search: AiVisibilityProviderSummary;
    openai_web_search: AiVisibilityProviderSummary;
    tavily_web_search: AiVisibilityProviderSummary;
  };

  recent_runs: AiVisibilityRun[];
}

export interface AiVisibilityResponse {
  success: boolean;
  data: AiVisibilityData;
}
