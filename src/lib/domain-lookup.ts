"use client";

import { z } from "zod";

import { domainRequest } from "@/features/vizo-domains/api";
import { domainSearchEnabled } from "@/features/vizo-domains/shared/purchase";

import { type Answers, mergeAnswers } from "./domain-answers";
import type { DomainResult } from "./domain-names";

const offers = z.object({ results: z.record(z.string(), z.object({ available: z.boolean(), price: z.object({ registration_rwf: z.number(), renewal_rwf: z.number().nullable() }).nullable() })) });

/** Asks the public registries and, when Vizo's registrar search is open, the registrar. One of the two is enough for an answer. */
export async function lookupNames(label: string, signal: AbortSignal): Promise<{ answers: Answers } | { message: string }> {
  const [registry, registrar] = await Promise.all([
    fetch(`/api/domain-check?name=${encodeURIComponent(label)}`, { signal }).then(async (response) => {
      const body = (await response.json()) as { results?: DomainResult[]; message?: string };
      return response.ok && body.results ? { results: body.results } : { message: body.message };
    }).catch(() => ({ message: undefined })),
    domainSearchEnabled ? domainRequest("get_api_domains_search", offers, { query: { q: label }, signal }).then((response) => response.data.results).catch(() => null) : null,
  ]);
  const results = "results" in registry ? registry.results : null;
  if (!results && !registrar) return { message: ("message" in registry && registry.message) || "The search did not work. Please try again." };
  return { answers: mergeAnswers(results ?? [], registrar) };
}
