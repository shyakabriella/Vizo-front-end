"use client";

import { z } from "zod";

import { domainRequest } from "@/features/vizo-domains/api";
import { errorCode } from "@/features/vizo-domains/shared/outcome";
import { domainSearchEnabled } from "@/features/vizo-domains/shared/purchase";

import { type Answers, mergeAnswers } from "./domain-answers";
import type { DomainResult } from "./domain-names";

const offers = z.object({ results: z.record(z.string(), z.object({ available: z.boolean(), tier: z.string().nullable(), price: z.object({ registration_rwf: z.number(), renewal_rwf: z.number().nullable() }).nullable() })) });

/** `confirmed` means that the registrar answered, not only the public registries. */
export type Lookup = { answers: Answers; confirmed: boolean } | { message: string };

/**
 * Asks the public registries and, when Vizo's registrar search is open, the registrar.
 * While that search is open, the public registries can only say that a name is taken, never that it is available.
 * `registrar` says whether that search is open, `all` also asks for the endings that the homepage does not list.
 */
export async function lookupNames(label: string, signal: AbortSignal, { registrar: open = domainSearchEnabled, all = false }: { registrar?: boolean; all?: boolean } = {}): Promise<Lookup> {
  let refused = false;
  const [registry, registrar] = await Promise.all([
    fetch(`/api/domain-check?name=${encodeURIComponent(label)}${all ? "&all=1" : ""}`, { signal }).then(async (response) => {
      const body = (await response.json()) as { results?: DomainResult[]; message?: string };
      return response.ok && body.results ? { results: body.results } : { message: body.message };
    }).catch(() => ({ message: undefined })),
    open ? domainRequest("get_api_domains_search", offers, { query: { q: label }, signal }).then((response) => response.data.results).catch((cause: unknown) => {
      refused = errorCode(cause) === "invalid_name";
      return null;
    }) : null,
  ]);
  if (refused) return { message: "This name is reserved and cannot be registered through Vizo. Try another name." };
  const results = "results" in registry ? registry.results : null;
  if (!results && !registrar) return { message: ("message" in registry && registry.message) || "The search did not work. Please try again." };
  return { answers: mergeAnswers(results ?? [], registrar, open), confirmed: registrar !== null };
}
