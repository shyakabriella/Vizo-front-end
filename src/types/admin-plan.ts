export type PlanStatusFilter = "all" | "active" | "inactive";

/** The API decides which features exist, so this is not a fixed list. */
export type PlanFeature = string;

export interface PlanFeatureOption {
  value: PlanFeature;
  label: string;
}

export type PlanLimitKey =
  | "businesses"
  | "locations"
  | "offerings"
  | "media_assets"
  | "knowledge_entries"
  | "team_members";

export type PlanLimits = Record<PlanLimitKey, number | null>;

export interface AdminPlan {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  monthly_price: string;
  yearly_price: string;
  currency: string;
  trial_days: number;
  limits: PlanLimits;
  features: PlanFeature[];
  highlights: string[];
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  subscriptions_count: number | null;
  created_at: string;
  updated_at: string;
}

export interface AdminPlanForm {
  name: string;
  slug: string;
  description: string;
  monthly_price: string;
  yearly_price: string;
  currency: string;
  trial_days: number;
  limits: PlanLimits;
  features: PlanFeature[];
  highlights: string[];
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
}

export interface PlanPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface PlanListResponse {
  success: boolean;
  data: {
    plans: AdminPlan[];
    available_features: PlanFeatureOption[];
    pagination: PlanPagination;
  };
}

export interface PlanResponse {
  success: boolean;
  message?: string;
  data: {
    plan: AdminPlan;
  };
}

export interface PlanMessageResponse {
  success: boolean;
  message: string;
}
