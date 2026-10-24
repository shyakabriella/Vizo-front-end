export interface ExternalVisibilityBusiness {
  id: string;
  name: string;
  slug: string;
}

export interface ExternalVisibilityCheck {
  key: string;
  label: string;
  passed: boolean;
  points: number;
  max_points: number;
  current?: number;
  total?: number;
}

export interface ExternalVisibilitySignal {
  score: number;
  max_score: number;
  status: string;
  checks: ExternalVisibilityCheck[];
}

export interface SearchIntentQuery {
  id: string;
  query: string;
  intent: string | null;
  source: string | null;
  score: number;
  status: string;
  matched_terms: string[];
  missing_terms: string[];
}

export interface SearchIntentRelevance {
  score: number | null;
  max_score: number;
  status: string;

  summary: {
    total_queries: number;
    strong_queries: number;
    developing_queries: number;
    weak_queries: number;
  };

  queries: SearchIntentQuery[];
  note: string;
}

export interface ExternalProminenceSignal {
  score: number;
  max_score: number;
  grade: string | null;
  status: string | null;
  total_citations: number;
  verified_citations: number;
  official_citations: number;
  average_nap_score: number | null;
}

export interface QueryVisibilityRow {
  query: string;

  relevance: {
    score: number;
    status: string | null;
    matched_terms: string[];
    missing_terms: string[];
  };

  google: {
    status: string;
    impressions: number;
    clicks: number;
    ctr: number | null;
    position: number | null;
    matching_pages: string[];
    last_synced_at: string | null;
  };

  ai: {
    status: string;
    mentioned: boolean;
    website_cited: boolean;
    last_checked_at: string | null;

    providers: Array<{
      provider: string | null;
      run_status: string | null;
      mentioned: boolean;
      website_cited: boolean;
      checked_at: string | null;
    }>;
  };

  visibility_gap: string;
}

export interface QueryVisibilityMatrix {
  summary: {
    total_queries: number;
    google_visible_queries: number;
    ai_mentioned_queries: number;
    visible_anywhere: number;
    strong_match_no_external_evidence: number;
  };

  queries: QueryVisibilityRow[];
  note: string;
}

export interface ExternalVisibilityEvidence {
  google_search_console_connected: boolean;

  google: {
    impressions: number;
    clicks: number;
    last_synced_at: string | null;
  };

  ai: {
    providers_checked: number;
    total_queries: number;
    mentioned_queries: number;
    cited_queries: number;

    providers: Array<{
      provider: string;
      status: string;
      score: number;
      total_queries: number;
      mentioned_queries: number;
      cited_queries: number;
      completed_at: string | null;
    }>;
  };
}

export interface ExternalVisibilityAction {
  key: string;
  title: string;
  description: string;
  priority: string;
  category: string;
}

export interface BusinessExternalVisibility {
  business: ExternalVisibilityBusiness;

  signals: {
    relevance: ExternalVisibilitySignal;
    search_intent_relevance: SearchIntentRelevance;
    query_visibility_matrix: QueryVisibilityMatrix;
    location_confidence: ExternalVisibilitySignal;
    external_prominence: ExternalProminenceSignal;
    visibility_evidence: ExternalVisibilityEvidence;
  };

  diagnosis: {
    status: string;
    top_problem: string | null;
  };

  next_actions: ExternalVisibilityAction[];
  disclaimer: string;
}

export interface BusinessExternalVisibilityResponse {
  data: BusinessExternalVisibility;
}
