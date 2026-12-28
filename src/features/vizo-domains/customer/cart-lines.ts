import { type Answers, priceOf } from "../../../lib/domain-answers.ts";
import type { DomainPrice, DomainPrices } from "../../../lib/domain-prices.ts";

/**
 * ready: free, sold by Vizo and with an approved price. no_price: free, but no administrator approved a price yet.
 * not_sold: Vizo does not sell this ending online. unknown: nobody could confirm whether the name is free.
 */
export type LineState = "checking" | "ready" | "no_price" | "not_sold" | "premium" | "taken" | "unknown";
export type Line = { name: string; state: LineState; price: DomainPrice | null };

export const endingOf = (name: string) => name.slice(name.indexOf(".") + 1);

/** `sold` is the list of endings that Vizo sells, or null while it is not known. */
export function lineOf(name: string, { answers, checked, prices, sold }: { answers: Answers | undefined; checked: boolean; prices: DomainPrices; sold: readonly string[] | null }): Line {
  const answer = answers?.[name];
  const line = (state: LineState, price: DomainPrice | null = null): Line => ({ name, state, price });
  if (answer?.status === "taken") return line("taken");
  if (answer?.premium) return line("premium");
  if (sold && !sold.includes(endingOf(name))) return line(answer || checked ? "not_sold" : "checking");
  if (!answer) return line(checked ? "unknown" : "checking");
  const price = priceOf(name, prices, answer);
  if (answer.status === "unknown") return line("unknown", price);
  return price && sold ? line("ready", price) : line("no_price");
}

/** Only names that can really be bought now count. Prices already include tax, and Vizo adds nothing on top. */
export function totals(lines: readonly Line[]): { count: number; first: number; renewal: number } {
  const ready = lines.filter((line) => line.state === "ready" && line.price);
  return { count: ready.length, first: ready.reduce((sum, line) => sum + line.price!.first, 0), renewal: ready.reduce((sum, line) => sum + (line.price!.renewal ?? 0), 0) };
}

/**
 * What a customer can do now. Each ability has its own switch on the server, which checks every request again.
 * Searching and the cart always work. A closed shop never hides them.
 */
export type Abilities = { registrarSearch: boolean; order: boolean };
export function abilitiesOf(capabilities: { lookup_enabled: boolean; checkout: boolean }): Abilities {
  return { registrarSearch: capabilities.lookup_enabled, order: capabilities.checkout };
}
