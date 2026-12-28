import type { DomainResult, DomainStatus } from "./domain-names";
import type { DomainPrice, DomainPrices } from "./domain-prices";

/** One name in the answer of the Vizo search, which asks the registrar. */
export type RegistrarOffer = { available: boolean; price: { registration_rwf: number; renewal_rwf: number | null } | null };
export type Answer = { status: DomainStatus; price?: DomainPrice | null };
export type Answers = Record<string, Answer>;

/** The registrar's answer wins, because it decides what Vizo can really sell. Other names keep the public registry answer. */
export function mergeAnswers(registry: DomainResult[], registrar: Record<string, RegistrarOffer> | null): Answers {
  const answers: Answers = Object.fromEntries(registry.map((item) => [item.name, { status: item.status }]));
  for (const [name, offer] of Object.entries(registrar ?? {})) {
    answers[name] = offer.available
      ? { status: "available", price: offer.price && { first: offer.price.registration_rwf, renewal: offer.price.renewal_rwf } }
      : { status: "taken", price: null };
  }
  return answers;
}

/** The price for this exact name when the registrar gave one, otherwise the approved price of its ending. Null means: ask Vizo. */
export function priceOf(name: string, prices: DomainPrices, answer?: Answer): DomainPrice | null {
  return answer?.price !== undefined ? answer.price : prices[name.slice(name.indexOf(".") + 1)] ?? null;
}
