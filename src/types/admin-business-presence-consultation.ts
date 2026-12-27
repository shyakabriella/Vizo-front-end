import type {
  WebsiteAuditCategoryScore,
  WebsiteAuditFinding,
  WebsiteAuditPlanAction,
  WebsiteAuditProgress,
  WebsiteAuditQuickWin,
  WebsiteAuditVizoHelp,
  WebsiteConsultationStatus,
} from "@/types/admin-website-consultation";

export type BusinessPresenceConsultationInput = {
  business_name: string;
  category: string;
  city: string;
  country: string;

  phone?: string;
  whatsapp?: string;
  email?: string;
  description?: string;

  services?: string[];

  facebook_url?: string;
  instagram_url?: string;
  tiktok_url?: string;
  linkedin_url?: string;
  youtube_url?: string;

  google_maps_url?: string;
  google_business_url?: string;
};

export type BusinessPresenceHistoryItem = {
  public_id: string;
  business_name: string;
  category: string;
  city: string;
  country: string;

  overall_score: number;

  grade?: string | null;
  status?: string | null;

  consultation_status:
    WebsiteConsultationStatus;

  scanned_at?: string | null;
  created_at?: string | null;
};

export type BusinessPresenceHistoryResponse = {
  reports: BusinessPresenceHistoryItem[];

  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type BusinessPresenceConsultationCreated = {
  report: {
    public_id: string;
    business_name: string;
    category: string;
    city: string;
    country: string;

    overall_score: number;

    grade?: string | null;
    status?: string | null;

    consultation_status:
      WebsiteConsultationStatus;

    scanned_at?: string | null;
  };

  audit: Record<string, unknown>;

  advice?:
    | Record<string, unknown>
    | null;
};

export type BusinessPresenceConsultationReport = {
  report: {
    public_id: string;
    report_type: string;

    business_name: string;
    category: string;
    city: string;
    country: string;

    consultation_status:
      WebsiteConsultationStatus;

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

    categories: Record<
      string,
      WebsiteAuditCategoryScore
    >;
  };

  summary: {
    strengths?: number;
    issues?: number;
    unavailable?: number;
    high_priority_issues?: number;
  };

  strengths: WebsiteAuditFinding[];
  issues: WebsiteAuditFinding[];

  priority_recommendations:
    WebsiteAuditFinding[];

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

  submitted_profile?: Record<
    string,
    unknown
  >;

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
