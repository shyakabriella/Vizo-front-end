import { z } from "zod";

import {
  providerKey,
} from "./seo-intelligence-contract.ts";

const count = z.number().int().nonnegative();

const percentage = z.number()
  .finite()
  .min(0)
  .max(100);

export const growthCategory = z.enum([
  "measurement_quality",
  "business_discovery",
  "competitor_research",
  "citation_quality",
  "external_presence",
]);

export const growthEvidence = z.object({
  provider: providerKey.optional(),

  run_id: z.string().nullable().optional(),

  completed_at: z.iso.datetime({
    offset: true,
  }).nullable().optional(),

  status: z.string().optional(),

  requested_queries: count.nullable().optional(),

  successful_checks: count.nullable().optional(),

  coverage_percent:
    percentage.nullable().optional(),

  mentioned_queries: count.nullable().optional(),

  mention_rate_percent:
    percentage.nullable().optional(),

  sampled_checks: count.optional(),

  candidate_names: z.array(
    z.string().min(3).max(100)
  ).max(5).optional(),

  identity_verified:
    z.literal(false).optional(),

  unverified_records: count.optional(),

  total_records: count.optional(),

  external_reference_candidates:
    count.optional(),

  independent_authority_confirmed:
    z.literal(false).optional(),
}).superRefine((value, context) => {
  if (
    value.mentioned_queries != null
    && value.successful_checks != null
    && value.mentioned_queries
      > value.successful_checks
  ) {
    context.addIssue({
      code: "custom",
      path: ["mentioned_queries"],
      message: "Mentions exceed successful checks.",
    });
  }

  if (
    value.unverified_records != null
    && value.total_records != null
    && value.unverified_records
      > value.total_records
  ) {
    context.addIssue({
      code: "custom",
      path: ["unverified_records"],
      message: "Unverified count exceeds total.",
    });
  }

  if (
    value.mention_rate_percent != null
  ) {
    const successful =
      value.successful_checks;

    const mentioned =
      value.mentioned_queries;

    if (
      !successful
      || mentioned == null
      || Math.abs(
        Math.round(
          mentioned * 1000 / successful
        ) / 10 - value.mention_rate_percent
      ) > 0.051
    ) {
      context.addIssue({
        code: "custom",
        path: ["mention_rate_percent"],
        message: "Inconsistent mention rate.",
      });
    }
  }

  if (
    value.coverage_percent != null
  ) {
    const requested =
      value.requested_queries;

    const successful =
      value.successful_checks;

    if (
      !requested
      || successful == null
      || successful > requested
      || Math.abs(
        Math.round(
          successful * 1000 / requested
        ) / 10 - value.coverage_percent
      ) > 0.051
    ) {
      context.addIssue({
        code: "custom",
        path: ["coverage_percent"],
        message: "Inconsistent coverage rate.",
      });
    }
  }
});

export const growthAction = z.object({
  key: z.string()
    .min(1)
    .max(150)
    .regex(/^[a-z0-9_]+$/),

  title: z.string().min(1).max(250),

  reason: z.string().min(1).max(1000),

  recommendation: z.string()
    .min(1)
    .max(1500),

  priority: z.enum([
    "high",
    "medium",
    "low",
  ]),

  category: growthCategory,

  destination: z.literal(
    "visibility_workspace"
  ),

  evidence: growthEvidence,

  completion_verified: z.literal(false),
});

export const growthRecommendations =
  z.object({
    version: z.literal(1),

    scope: z.literal(
      "business_visibility_growth"
    ),

    source: z.literal(
      "recorded_visibility_evidence"
    ),

    action_count: count,

    actions: z.array(growthAction).max(50),

    ranking_improvement_guaranteed:
      z.literal(false),

    hosted_website_attribution_verified:
      z.literal(false),

    automatic_actions_performed:
      z.literal(false),
  }).superRefine((value, context) => {
    if (
      value.action_count !== value.actions.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["action_count"],
        message: "Recommendation count mismatch.",
      });
    }

    const unique = new Set(
      value.actions.map(
        (action) => action.key
      )
    );

    if (
      unique.size !== value.actions.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["actions"],
        message: "Duplicate recommendation keys.",
      });
    }
  });

export type GrowthRecommendations =
  z.infer<typeof growthRecommendations>;

export type GrowthAction =
  z.infer<typeof growthAction>;

export type GrowthCategory =
  z.infer<typeof growthCategory>;
