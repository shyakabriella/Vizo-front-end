import { z } from "zod";
import { seoSettings } from "./seo-contract.ts";
import {
  growthRecommendations,
} from "./seo-growth-contract.ts";
import {
  visibilityEvidence,
  competitorEvidence,
  citationEvidence,
} from "./seo-intelligence-contract.ts";
import {
  technicalSeoResponse,
} from "./seo-technical-contract.ts";

const action = z.enum([
  "domains",
  "overview",
  "pages",
  "design",
  "seo",
  "publication",
  "media",
]);

const evidence = z.object({
  scope: z.literal("draft"),
  source: z.string().nullable(),
  path: z.string().nullable(),
  status: z.string(),
  reason: z.string().optional(),
});

export const seoAuditResponse = z.object({
  version: z.number(),
  scope: z.literal("draft"),

  created_at: z.iso.datetime({
    offset: true,
  }),

  score: z.number().min(0).max(100).nullable(),

  points: z.number().nonnegative(),
  maximum: z.number().nonnegative(),
  measured: z.number().int().nonnegative(),

  total_checks: z.number().int().nonnegative().optional(),

  measurement_coverage: z.number()
    .min(0)
    .max(100)
    .optional(),

  score_type: z.literal("draft_readiness").optional(),

  checks: z.array(z.object({
    key: z.string(),
    label: z.string(),

    status: z.enum([
      "pass",
      "warning",
      "fail",
      "not_measured",
    ]),

    weight: z.number().nonnegative(),
    action,
    path: z.string().nullable(),
    evidence: evidence.optional(),
  })),

  recommendations: z.array(z.object({
    key: z.string(),
    title: z.string(),

    priority: z.enum([
      "high",
      "medium",
      "low",
    ]),

    message: z.string(),
    action,
    path: z.string().nullable(),
    evidence: evidence.optional(),
  })).optional(),
});

export const bingConnectionState = z.enum([
  "configuration_required",
  "domain_not_ready",
  "reconnect_required",
  "verification_required",
  "connected",
]);

export const seoDashboardResponse = z.object({
  revision: z.string().regex(/^[a-f0-9]{64}$/),

  can_edit: z.boolean(),

  settings: seoSettings.nullable(),

  pages: z.record(
    z.string(),
    z.object({
      title: z.string(),
      seo_title: z.string().nullish(),
      seo_description: z.string().nullish(),
      description: z.string().nullish(),
    }),
  ),

  business_name: z.string(),
  description: z.string().nullish(),

  audit: seoAuditResponse.nullable(),

  launch_enabled: z.boolean(),
  publicly_accessible: z.boolean(),

  technical: technicalSeoResponse.optional(),

  visibility_evidence:
    visibilityEvidence.optional(),

  competitor_evidence:
    competitorEvidence.optional(),

  citation_evidence:
    citationEvidence.optional(),

  growth_recommendations:
    growthRecommendations.optional(),

  providers: z.object({
    google: z.object({
      monitoring_mode: z.enum([
        "platform_managed",
        "individual",
      ]).optional(),

      hostname: z.string().nullish(),

      state: z.enum([
        "matching_property",
        "configuration_required",
      ]),

      property: z.string().nullish(),

      connected: z.boolean().default(false),

      selected_property: z.string().nullish(),

      eligible_properties: z.array(
        z.string()
      ).default([]),

      permission_level: z.string().nullish(),

      last_synced_at: z.string().nullish(),

      can_manage: z.boolean().default(false),

      can_read_performance:
        z.boolean().default(false),

      can_submit_sitemap:
        z.boolean().default(false),
    }),

    bing: z.object({
      state: bingConnectionState,

      connected: z.boolean().default(false),

      connected_property: z.string().nullish(),

      can_connect: z.boolean().default(false),

      can_disconnect: z.boolean().default(false),

      can_read_performance: z.boolean().default(false),

      can_submit_sitemap: z.boolean().default(false),

      property: z.string().nullish(),
      verified_at: z.string().nullish(),
      last_synced_at: z.string().nullish(),
    }),

    indexnow: z.object({
      state: z.enum([
        "enabled",
        "disabled",
        "unavailable",
      ]),
    }),
  }),

  indexnow_history: z.array(z.object({
    public_id: z.string(),
    status: z.string(),

    http_status: z.number()
      .int()
      .nullable(),

    trigger: z.string().nullish(),
    completed_at: z.string().nullish(),
  })).default([]),

  visibility: z.array(z.object({
    public_id: z.string(),
    provider: z.string(),
    status: z.string(),
    completed_at: z.string(),

    total_queries: z.number()
      .int()
      .nonnegative()
      .nullable(),

    mentioned_queries: z.number()
      .int()
      .nonnegative()
      .nullable(),
  })),

  citations: z.array(z.object({
    public_id: z.string(),
    platform: z.string().nullish(),
    source_category: z.string().nullish(),
    verified_at: z.string(),
  })),
});

export type SeoDashboardData =
  z.infer<typeof seoDashboardResponse>;

export type SeoAuditData =
  z.infer<typeof seoAuditResponse>;


export const hostedGooglePerformance = z.object({
  property: z.string(),

  monitoring_mode: z.string().optional(),

  hostname: z.string().optional(),


  period_start: z.iso.date(),

  period_end: z.iso.date(),

  synced_at: z.iso.datetime({
    offset: true,
  }),

  metrics: z.object({
    clicks: z.number().finite().nonnegative(),
    impressions: z.number().finite().nonnegative(),
    ctr: z.number().finite().min(0).max(1),
    position: z.number().finite().nonnegative(),
  }).nullable(),
});

export const hostedGoogleSitemapResult = z.object({
  accepted: z.boolean(),
  sitemap: z.string().url(),
});

export type HostedGooglePerformance =
  z.infer<typeof hostedGooglePerformance>;


export const hostedBingConnection = z.object({
  state: bingConnectionState,
  property: z.string().nullish(),
  connected_property: z.string().nullish(),
  verified_at: z.string().nullish(),
  last_synced_at: z.string().nullish(),
});

export const hostedBingPerformance = z.object({
  provider: z.literal("bing"),
  property: z.string().url(),

  state: z.enum([
    "measured",
    "not_measured",
  ]),

  measurements: z.array(z.object({
    provider_date: z.string().min(1).max(128),
    clicks: z.number().finite().nonnegative(),
    impressions: z.number().finite().nonnegative(),
  })),

  retrieved_at: z.iso.datetime({
    offset: true,
  }),
}).refine(
  (value) =>
    value.state === "measured"
      ? value.measurements.length > 0
      : value.measurements.length === 0,
  {
    message: "Inconsistent Bing measurement state",
  }
);

export const hostedBingSitemapResult = z.object({
  provider: z.literal("bing"),
  accepted: z.boolean(),
  property: z.string().url(),
  sitemap: z.string().url(),
  indexing_verified: z.literal(false),
  submitted_at: z.iso.datetime({
    offset: true,
  }),
});

export type HostedBingPerformance =
  z.infer<typeof hostedBingPerformance>;
