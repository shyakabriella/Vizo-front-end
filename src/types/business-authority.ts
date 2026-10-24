export interface AuthorityBusiness {
  id: string;
  name: string;
  slug: string;
}

export interface AuthorityCheck {
  key: string;
  title: string;
  passed: boolean;
  points: number;
  max_points: number;
  action: string | null;
  current?: number | null;
  target?: number | null;
}

export interface AuthorityNextAction {
  key: string;
  title: string;
  action: string | null;
  impact_points?: number;
  remaining_points?: number;
}

export interface BusinessAuthority {
  business: AuthorityBusiness;
  score: number;
  max_score: number;
  percentage: number;
  grade: string;
  status: string;

  summary: {
    completed_checks: number;
    total_checks: number;
    published_offerings: number;
    social_profiles: number;
    search_console_connected: boolean;
    google_visibility_tracking: boolean;
  };

  checks: AuthorityCheck[];
  next_actions: AuthorityNextAction[];
  note: string;
}

export interface ExternalAuthorityCitation {
  id: string;
  platform: string;
  category: string;
  status: string;
  official: boolean;
  nap_score: number | null;
  url: string;
}

export interface GoogleBusinessProfileAuthority {
  found: boolean;
  status: string | null;
  official: boolean;
  nap_score: number | null;
}

export interface BusinessExternalAuthority {
  business: AuthorityBusiness;
  score: number;
  max_score: number;
  grade: string;
  status: string;

  summary: {
    total_citations: number;
    verified_citations: number;
    official_citations: number;
    verified_official_citations: number;
    source_categories: number;
    average_nap_score: number | null;

    google_business_profile: GoogleBusinessProfileAuthority;
  };

  checks: AuthorityCheck[];
  next_actions: AuthorityNextAction[];
  citations: ExternalAuthorityCitation[];

  note: string;
}

export interface CitationProviderHealth {
  provider: string;
  available: boolean;
  status: string;
  last_error: string | null;
  last_success_at: string | null;
  last_error_at: string | null;
  cooldown_until: string | null;
}

export interface CitationProviderStatus {
  configured: boolean;
  healthy: boolean;
  usable: boolean;
  health: CitationProviderHealth;
}

export interface CitationDiscoveryStatus {
  provider_status: {
    active_provider: string | null;
    providers: Record<string, CitationProviderStatus>;
  };

  recent_discoveries: Array<{
    public_id: string;
    platform: string;
    profile_url: string;
    status: string;
    discovered_by: string;
    discovered_at: string | null;
  }>;
}

export type DiscoverabilityPriority = "critical" | "high" | "medium" | "low";

export interface DiscoverabilityIdentity {
  business_name: string;
  location: string | null;
  recommended_public_identity: string;
  phone: string | null;
  website: string | null;
  has_name: boolean;
  has_location: boolean;
  has_phone: boolean;
  has_website: boolean;
}

export interface DiscoverabilityScore {
  score: number;
  max_score: number;
  grade: string;
  status: string;
}

export interface DiscoverabilityExternalAuthority extends DiscoverabilityScore {
  total_citations: number;
  verified_citations: number;
  official_citations: number;
  source_categories: number;
  average_nap_score: number | null;
}

export interface DiscoverabilityPlatform {
  label: string;
  present: boolean;
  verified: boolean;
  priority: DiscoverabilityPriority;
}

export interface DiscoverabilityGrowthAction {
  key: string;
  title: string;

  /*
   * The backend currently supplies descriptive
   * recommendation text. These optional aliases
   * keep the UI tolerant as the Growth Engine
   * evolves.
   */
  description?: string | null;
  action?: string | null;

  priority: DiscoverabilityPriority;

  category?: string | null;
  area?: string | null;
}

export interface BusinessDiscoverabilityGrowth {
  business: AuthorityBusiness;

  identity: DiscoverabilityIdentity;

  readiness: DiscoverabilityScore;

  external_authority: DiscoverabilityExternalAuthority;

  platform_presence: Record<string, DiscoverabilityPlatform>;

  growth_plan: {
    total_actions: number;
    critical_actions: number;
    high_priority_actions: number;
    actions: DiscoverabilityGrowthAction[];
  };

  note: string;
}

export interface BusinessAuthorityResponse {
  data: BusinessAuthority;
}

export interface BusinessExternalAuthorityResponse {
  data: BusinessExternalAuthority;
}

export interface BusinessDiscoverabilityGrowthResponse {
  data: BusinessDiscoverabilityGrowth;
}

export interface CitationDiscoveryStatusResponse {
  data: CitationDiscoveryStatus;
}

export interface CitationDiscoveryQueueResponse {
  message: string;

  data: {
    business?: {
      id: string;
      name: string;
    };

    provider?: string;

    provider_status?: CitationDiscoveryStatus["provider_status"];
  };
}
