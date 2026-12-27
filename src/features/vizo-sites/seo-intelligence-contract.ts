import { z } from "zod";

const count = z.number().int().nonnegative();

const percentage = z.number()
  .finite()
  .min(0)
  .max(100);

const date = z.iso.datetime({
  offset: true,
}).nullable();

export const providerKey = z.enum([
  "gemini_native",
  "gemini_google_search",
  "openai_web_search",
  "tavily_web_search",
]);

const providerMode = z.enum([
  "native",
  "ai_web_search",
  "search_discovery",
]);

const expectedModes = {
  gemini_native: "native",
  gemini_google_search: "ai_web_search",
  openai_web_search: "ai_web_search",
  tavily_web_search: "search_discovery",
} as const;

export const visibilityProvider = z.object({
  provider: providerKey,
  label: z.string(),
  mode: providerMode,

  run_id: z.string().nullable(),
  status: z.string(),

  completed_at: date,

  requested_queries: count.nullable(),
  successful_checks: count.nullable(),
  failed_checks: count.nullable(),

  mentioned_queries: count.nullable(),
  cited_queries: count.nullable(),

  mention_rate_percent: percentage.nullable(),
  citation_rate_percent: percentage.nullable(),
  coverage_percent: percentage.nullable(),

  recorded_score: percentage.nullable(),

  quota_limited: z.boolean(),
  measurement_available: z.boolean(),
}).superRefine((value, context) => {
  function reject(
    field: string,
    message: string
  ) {
    context.addIssue({
      code: "custom",
      path: [field],
      message,
    });
  }

  if (
    value.mode !== expectedModes[value.provider]
  ) {
    reject(
      "mode",
      "Provider measurement mode mismatch."
    );
  }

  if (!value.measurement_available) {
    for (const field of [
      "mention_rate_percent",
      "citation_rate_percent",
      "recorded_score",
    ] as const) {
      if (value[field] !== null) {
        reject(
          field,
          "Unavailable measurements must remain null."
        );
      }
    }
  } else {
    if (
      !value.run_id
      || !value.completed_at
      || !value.successful_checks
      || !["completed", "partial"].includes(
        value.status
      )
    ) {
      reject(
        "measurement_available",
        "Measurement requires a recorded eligible run."
      );
    }

    if (
      value.mention_rate_percent === null
      && value.citation_rate_percent === null
    ) {
      reject(
        "measurement_available",
        "No measured rates were provided."
      );
    }
  }

  if (
    value.successful_checks !== null
    && value.requested_queries !== null
    && value.successful_checks > value.requested_queries
    && value.measurement_available
  ) {
    reject(
      "successful_checks",
      "Successful checks exceed requested queries."
    );
  }

  for (const [countField, rateField] of [
    ["mentioned_queries", "mention_rate_percent"],
    ["cited_queries", "citation_rate_percent"],
  ] as const) {
    const numerator = value[countField];
    const rate = value[rateField];

    if (rate === null) continue;

    if (
      numerator === null
      || !value.successful_checks
      || numerator > value.successful_checks
    ) {
      reject(
        rateField,
        "Invalid measurement denominator."
      );

      continue;
    }

    const expected = Math.round(
      numerator * 1000 / value.successful_checks
    ) / 10;

    if (Math.abs(rate - expected) > 0.051) {
      reject(
        rateField,
        "Rate does not match recorded counts."
      );
    }
  }

  if (value.coverage_percent !== null) {
    if (
      !value.requested_queries
      || value.successful_checks === null
      || value.successful_checks > value.requested_queries
    ) {
      reject(
        "coverage_percent",
        "Coverage requires valid recorded counts."
      );
    } else {
      const expected = Math.round(
        value.successful_checks * 1000
          / value.requested_queries
      ) / 10;

      if (
        Math.abs(
          expected - value.coverage_percent
        ) > 0.051
      ) {
        reject(
          "coverage_percent",
          "Coverage does not match recorded counts."
        );
      }
    }
  }
});

export const visibilityEvidence = z.object({
  version: z.literal(1),

  scope: z.literal("business_visibility"),

  source: z.literal("recorded_provider_runs"),

  providers: z.array(visibilityProvider),

  providers_measured: count,
  providers_supported: z.literal(4),

  consumer_application_verified: z.literal(false),

  hosted_website_attribution_verified: z.literal(false),
}).superRefine((value, context) => {
  const unique = new Set(
    value.providers.map(
      (item) => item.provider
    )
  );

  if (
    unique.size !== 4
    || value.providers.length !== 4
  ) {
    context.addIssue({
      code: "custom",
      path: ["providers"],
      message: "Expected four distinct providers.",
    });
  }

  const measured = value.providers.filter(
    (item) => item.measurement_available
  ).length;

  if (measured !== value.providers_measured) {
    context.addIssue({
      code: "custom",
      path: ["providers_measured"],
      message: "Inconsistent measured provider count.",
    });
  }
});

export const competitorCandidate = z.object({
  name: z.string()
    .min(3)
    .max(100),

  observed_checks: count,

  alongside_business_checks: count,

  without_business_mention_checks: count,

  observation_rate_percent: percentage.nullable(),

  identity_verified: z.literal(false),
});

export const competitorProvider = z.object({
  provider: providerKey,
  label: z.string(),
  mode: providerMode,

  run_id: z.string().nullable(),
  run_status: z.string(),
  completed_at: date,

  state: z.enum([
    "not_measured",
    "candidates_observed",
    "no_candidates_recorded",
  ]),

  sampled_checks: count,

  stored_checks: count.nullable(),

  sample_truncated: z.boolean(),

  checks_with_candidates: count.nullable(),

  business_mentioned_checks: count.nullable(),

  candidate_count: count.nullable(),

  candidates_truncated: z.boolean(),

  candidates: z.array(
    competitorCandidate
  ).max(30),
}).superRefine((value, context) => {
  function reject(
    field: string,
    message: string
  ) {
    context.addIssue({
      code: "custom",
      path: [field],
      message,
    });
  }

  if (
    value.mode !== expectedModes[value.provider]
  ) {
    reject("mode", "Provider mode mismatch.");
  }

  if (value.sampled_checks > 200) {
    reject(
      "sampled_checks",
      "Sample exceeds supported limit."
    );
  }

  if (
    value.stored_checks !== null
    && value.sampled_checks > value.stored_checks
  ) {
    reject(
      "sampled_checks",
      "Sample exceeds stored checks."
    );
  }

  if (value.state === "not_measured") {
    if (
      value.sampled_checks !== 0
      || value.candidate_count !== null
      || value.candidates.length !== 0
    ) {
      reject(
        "state",
        "Unavailable competitor evidence is inconsistent."
      );
    }
  } else {
    if (
      value.sampled_checks === 0
      || value.candidate_count === null
    ) {
      reject(
        "state",
        "Observed evidence requires sampled checks."
      );
    }
  }

  if (
    value.state === "candidates_observed"
    && (
      !value.candidate_count
      || !value.candidates.length
    )
  ) {
    reject(
      "state",
      "Observed candidates are missing."
    );
  }

  if (
    value.state === "no_candidates_recorded"
    && (
      value.candidate_count !== 0
      || value.candidates.length !== 0
    )
  ) {
    reject(
      "state",
      "Unexpected candidates."
    );
  }

  if (
    value.candidate_count !== null
    && value.candidate_count < value.candidates.length
  ) {
    reject(
      "candidate_count",
      "Candidate count is inconsistent."
    );
  }

  for (const field of [
    "checks_with_candidates",
    "business_mentioned_checks",
  ] as const) {
    const item = value[field];

    if (
      item !== null
      && item > value.sampled_checks
    ) {
      reject(
        field,
        "Count exceeds sampled checks."
      );
    }
  }

  for (
    const [index, candidate]
    of value.candidates.entries()
  ) {
    const observed = candidate.observed_checks;

    const invalid =
      observed === 0
      || observed > value.sampled_checks
      || candidate.alongside_business_checks
        + candidate.without_business_mention_checks
        > observed;

    if (invalid) {
      context.addIssue({
        code: "custom",
        path: ["candidates", index],
        message: "Impossible observation counts.",
      });
    }

    if (value.sampled_checks > 0) {
      const expected = Math.round(
        observed * 1000 / value.sampled_checks
      ) / 10;

      if (
        candidate.observation_rate_percent === null
        || Math.abs(
          candidate.observation_rate_percent
            - expected
        ) > 0.051
      ) {
        context.addIssue({
          code: "custom",
          path: [
            "candidates",
            index,
            "observation_rate_percent",
          ],
          message: "Inconsistent observation rate.",
        });
      }
    }
  }
});

export const competitorEvidence = z.object({
  version: z.literal(1),

  scope: z.literal(
    "recorded_competitor_candidates"
  ),

  source: z.literal(
    "existing_provider_checks"
  ),

  identity_verified: z.literal(false),
  market_rank_verified: z.literal(false),
  market_share_verified: z.literal(false),

  providers: z.array(competitorProvider),
}).refine(
  (value) =>
    value.providers.length === 4
    && new Set(
      value.providers.map(
        (item) => item.provider
      )
    ).size === 4,
  {
    message: "Expected four distinct providers.",
    path: ["providers"],
  }
);

export const citationClassification = z.enum([
  "vizo_publication",
  "first_party_website",
  "business_profile",
  "external_reference_candidate",
  "unclassified",
]);

const classificationCount = z.object({
  recorded: count,
  verified: count,
}).refine(
  (value) => value.verified <= value.recorded,
  {
    message: "Verified count exceeds recorded citations.",
  }
);

export const citationItem = z.object({
  public_id: z.string(),

  platform: z.string().nullable(),

  source_category: z.string().nullable(),

  hostname: z.string().nullable(),

  classification: citationClassification,

  status: z.string(),

  verification_recorded: z.boolean(),

  verified_at: date,

  official_profile_recorded: z.boolean(),

  nap_score: percentage.nullable(),

  independent_authority_confirmed: z.literal(false),
}).superRefine((value, context) => {
  if (
    value.verification_recorded
    && (
      value.status !== "verified"
      || !value.verified_at
      || !value.hostname
      || value.classification === "unclassified"
    )
  ) {
    context.addIssue({
      code: "custom",
      path: ["verification_recorded"],
      message: "Invalid verification evidence.",
    });
  }

  if (
    !value.verification_recorded
    && (
      value.verified_at !== null
      || value.nap_score !== null
    )
  ) {
    context.addIssue({
      code: "custom",
      path: ["verification_recorded"],
      message: "Unverified citation exposes verified metrics.",
    });
  }
});

export const citationEvidence = z.object({
  version: z.literal(1),

  scope: z.literal(
    "business_citation_evidence"
  ),

  source: z.literal(
    "existing_citation_records"
  ),

  total_records: count,
  verified_records: count,
  unverified_records: count,
  excluded_invalid_records: count,

  classifications: z.record(
    citationClassification,
    classificationCount
  ),

  independent_authority_confirmed: z.literal(false),

  independently_owned_reference_count: z.null(),

  displayed_records: count,

  records_truncated: z.boolean(),

  items: z.array(citationItem).max(100),
}).superRefine((value, context) => {
  function reject(
    field: string,
    message: string
  ) {
    context.addIssue({
      code: "custom",
      path: [field],
      message,
    });
  }

  if (
    value.verified_records
      + value.unverified_records
      !== value.total_records
  ) {
    reject(
      "total_records",
      "Citation totals do not reconcile."
    );
  }

  const groups = Object.values(
    value.classifications
  );

  const recorded = groups.reduce(
    (sum, item) => sum + item.recorded,
    0
  );

  const verified = groups.reduce(
    (sum, item) => sum + item.verified,
    0
  );

  if (
    recorded !== value.total_records
    || verified !== value.verified_records
  ) {
    reject(
      "classifications",
      "Classification totals do not reconcile."
    );
  }

  if (
    value.displayed_records !== value.items.length
    || value.displayed_records > value.total_records
  ) {
    reject(
      "displayed_records",
      "Displayed record count is inconsistent."
    );
  }

  if (
    value.records_truncated
      !== (
        value.total_records
          > value.displayed_records
      )
  ) {
    reject(
      "records_truncated",
      "Record truncation state is inconsistent."
    );
  }
});

export type VisibilityEvidence =
  z.infer<typeof visibilityEvidence>;

export type CompetitorEvidence =
  z.infer<typeof competitorEvidence>;

export type CitationEvidence =
  z.infer<typeof citationEvidence>;

export type VisibilityProvider =
  z.infer<typeof visibilityProvider>;

export type CompetitorProvider =
  z.infer<typeof competitorProvider>;
