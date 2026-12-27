export interface GoogleVisibilityQuery {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GoogleVisibilitySnapshot {
  period_start: string;
  period_end: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  top_queries: GoogleVisibilityQuery[];
  synced_at: string | null;
}

export interface GoogleVisibilityChange {
  clicks: number | null;
  impressions: number | null;
  ctr: number | null;
  position: number | null;
}

export interface GoogleVisibilityOfferingPage extends GoogleVisibilitySnapshot {
  offering_id: number | null;
  name: string | null;
  page_url: string;
}

export interface GoogleVisibilityOfferings {
  available: boolean;
  total_pages: number;
  totals: {
    impressions: number;
    clicks: number;
  };
  pages: GoogleVisibilityOfferingPage[];
}


export interface HostedGoogleVisibilityPage
  extends GoogleVisibilitySnapshot {
  name: string | null;
  page_url: string;
}

export interface HostedGoogleVisibilityData {
  eligible: boolean;
  available: boolean;
  source: "vizo_hosted";
  hostname: string | null;
  page_url: string | null;
  latest: GoogleVisibilitySnapshot | null;
  change: GoogleVisibilityChange;
  history: GoogleVisibilitySnapshot[];
  pages: HostedGoogleVisibilityPage[];
}

export interface GoogleVisibilityData {
  hosted?: HostedGoogleVisibilityData;
  available: boolean;
  page_url: string | null;
  site_url: string | null;
  latest: GoogleVisibilitySnapshot | null;
  change: GoogleVisibilityChange;
  history: GoogleVisibilitySnapshot[];
  offerings: GoogleVisibilityOfferings;
}

export interface GoogleVisibilityResponse {
  success: boolean;
  data: GoogleVisibilityData;
}
