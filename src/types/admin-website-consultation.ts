export type WebsiteConsultationStatus =
  | "measured"
  | "completed"
  | "partial"
  | string;

export type WebsiteAuditRequester = {
  id: number;
  name: string;
  email: string;
};

export type WebsiteAuditHistoryItem = {
  public_id: string;
  domain: string;
  url: string;
  overall_score: number;
  grade?: string | null;
  status?: string | null;
  consultation_status: WebsiteConsultationStatus;
  scanned_at?: string | null;
  created_at?: string | null;
  requested_by?: WebsiteAuditRequester | null;
};

export type WebsiteAuditHistoryPagination = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type WebsiteAuditHistoryResponse = {
  reports: WebsiteAuditHistoryItem[];
  pagination: WebsiteAuditHistoryPagination;
};

export type WebsiteAuditCategoryScore = {
  score?: number | null;
  points?: number | null;
  available_points?: number | null;
  designed_points?: number | null;
  coverage?: number | null;
};

export type WebsiteAuditFinding = {
  key?: string;
  title?: string;
  label?: string;
  category?: string;
  priority?: string;
  status?: string;
  evidence?: unknown;
  description?: string;
  message?: string;
  recommendation?: string;
  why_it_matters?: string;
};

export type WebsiteAuditQuickWin = {
  title: string;
  why?: string;
  action?: string;
  priority?: string;
};

export type WebsiteAuditPlanAction = {
  title: string;
  action?: string;
  expected_improvement?: string;
};

export type WebsiteAuditVizoHelp = {
  problem?: string;
  vizo_feature?: string;
  how_it_helps?: string;
};

export type WebsiteAuditProgressSummary = {
  resolved_issue_count: number;
  new_issue_count: number;
  new_strength_count: number;
  lost_strength_count: number;
};

export type WebsiteAuditProgress = {
  available: boolean;
  message?: string | null;
  score_change?: number | null;
  coverage_change?: number | null;
  trend?: string | null;
  resolved_issues?: WebsiteAuditFinding[];
  new_issues?: WebsiteAuditFinding[];
  new_strengths?: WebsiteAuditFinding[];
  lost_strengths?: WebsiteAuditFinding[];
  summary?: WebsiteAuditProgressSummary;
};

export type WebsiteConsultationReport = {
  report: {
    public_id: string;
    report_type: string;
    domain: string;
    url: string;
    final_url?: string | null;

    business_name?: string | null;
    category?: string | null;
    city?: string | null;
    country?: string | null;

    consultation_status: WebsiteConsultationStatus;
    scanned_at?: string | null;
    created_at?: string | null;
  };

  executive_summary: {
    assessment: string;
    business_opportunity?: string | null;
  };

  scorecard: {
    overall_score: number;
    maximum_score: number;
    measurement_coverage: number;
    grade?: string | null;
    status?: string | null;
    categories: Record<string, WebsiteAuditCategoryScore>;
  };

  summary: {
    strengths?: number;
    issues?: number;
    unavailable?: number;
    high_priority_issues?: number;
  };

  strengths: WebsiteAuditFinding[];
  issues: WebsiteAuditFinding[];
  priority_recommendations: WebsiteAuditFinding[];
  quick_wins: WebsiteAuditQuickWin[];

  action_plan: {
    days_30: WebsiteAuditPlanAction[];
    days_60: WebsiteAuditPlanAction[];
    days_90: WebsiteAuditPlanAction[];
  };

  vizo_help: WebsiteAuditVizoHelp[];
  success_principles: string[];
  cautions: string[];

  progress: WebsiteAuditProgress;

  technical_evidence: {
    facts?: Record<string, unknown>;
    checks?: unknown[];
    unavailable_checks?: unknown[];
    measurement?: unknown;
  };

  ai: {
    available: boolean;
    provider?: string | null;
    model?: string | null;
    error?: string | null;
    score_changed_by_ai: boolean;
  };

  disclaimers: string[];
};

export type WebsiteConsultationCreated = {
  report: {
    public_id: string;
    domain: string;
    overall_score: number;
    grade?: string | null;
    status?: string | null;
    consultation_status: WebsiteConsultationStatus;
    scanned_at?: string | null;
  };
  audit: Record<string, unknown>;
  advice?: Record<string, unknown> | null;
};
