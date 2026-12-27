export interface GoogleSearchConsoleStatus {
  can_configure?: boolean;
  connected: boolean;
  site_url: string | null;
  permission_level: string | null;
  connected_at: string | null;
  last_synced_at: string | null;
}

export interface GoogleSearchConsoleProperty {
  site_url: string;
  permission_level: string | null;
}

export interface GoogleSearchConsolePerformanceRow {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
}

export interface GoogleSearchConsolePerformance {
  rows?: GoogleSearchConsolePerformanceRow[];
  responseAggregationType?: string;
}

export interface GoogleSearchConsolePerformanceResult {
  days: number;
  site_url: string;
  performance: GoogleSearchConsolePerformance;
}
