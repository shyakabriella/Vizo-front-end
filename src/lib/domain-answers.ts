import type { DomainResult, DomainStatus } from "./domain-names";
import type { DomainPrice, DomainPrices } from "./domain-prices";

/** One name in the answer of the Vizo search, which asks the registrar. */
export type RegistrarOffer = { available: boolean; tier?: string | null; price: { registration_rwf: number; renewal_rwf: number | null } | null };
/** `premium` names are free, but cost more than the normal price. Vizo does not sell them. */
export type Answer = { status: DomainStatus; price?: DomainPrice | null; premium?: true };
export type Answers = Record<string, Answer>;

/**
 * The registrar's answer wins, because it decides what Vizo can really sell.
 * With `registrarDecides`, only the registrar can call a name available. A name that it did not confirm becomes unknown, also when it did not answer at all.
 */
export function mergeAnswers(registry: DomainResult[], registrar: Record<string, RegistrarOffer> | null, registrarDecides = registrar !== null): Answers {
  const answers: Answers = Object.fromEntries(registry.map((item) => [item.name, registrarDecides && item.status === "available" ? { status: "unknown", price: null } : { status: item.status }]));
  for (const [name, offer] of Object.entries(registrar ?? {})) {
    answers[name] = offer.available && offer.tier && offer.tier !== "standard" ? { status: "available", price: null, premium: true }
      : offer.available
      ? { status: "available", price: offer.price && { first: offer.price.registration_rwf, renewal: offer.price.renewal_rwf } }
      : { status: "taken", price: null };
  }
  return answers;
}

/** The price for this exact name when the registrar gave one, otherwise the approved price of its ending. Null means: ask Vizo. */
export function priceOf(name: string, prices: DomainPrices, answer?: Answer): DomainPrice | null {
  return answer?.price !== undefined ? answer.price : prices[name.slice(name.indexOf(".") + 1)] ?? null;
}
