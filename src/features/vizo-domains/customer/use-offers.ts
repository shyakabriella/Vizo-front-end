"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";

import type { Answers } from "@/lib/domain-answers";
import { lookupNames } from "@/lib/domain-lookup";
import { splitDomain } from "@/lib/domain-names";
import type { DomainPrices } from "@/lib/domain-prices";
import { domainSearchEnabled } from "../shared/purchase";
import { capabilitySchema, catalogSchema } from "../shared/schemas";
import { useDomainQuery } from "../shared/use-domain";
import { abilitiesOf, lineOf } from "./cart-lines";

const priceList = z.object({ currency: z.string(), prices: z.array(z.object({ extension: z.string(), registration_rwf: z.number().int().positive(), renewal_rwf: z.number().int().positive() })) });
type Check = { state: "checking" } | { state: "done"; answers: Answers; confirmed: boolean } | { state: "failed"; message: string };

/** Availability, approved prices and open abilities, shared by the search, the cart and the checkout. */
export function useOffers() {
  const capabilities = useDomainQuery("get_api_my_domains_capabilities", capabilitySchema);
  const catalog = useDomainQuery("get_api_domains_extensions", catalogSchema);
  const list = useDomainQuery("get_api_domains_prices", priceList);
  const [checks, setChecks] = useState<Record<string, Check>>({});
  const running = useRef(new Map<string, AbortController>());

  const abilities = useMemo(() => capabilities.data && abilitiesOf(capabilities.data), [capabilities.data]);
  // Without an answer about the switches, this build's own setting counts. The server refuses what is closed.
  const settled = Boolean(capabilities.data || capabilities.error);
  const registrar = abilities?.registrarSearch ?? domainSearchEnabled;

  useEffect(() => {
    const map = running.current;
    return () => { map.forEach((controller) => controller.abort()); map.clear(); };
  }, []);

  const check = useCallback(async (label: string) => {
    if (running.current.has(label)) return;
    const controller = new AbortController();
    running.current.set(label, controller);
    const timer = window.setTimeout(() => controller.abort("slow"), 20_000);
    setChecks((previous) => ({ ...previous, [label]: { state: "checking" } }));
    let next: Check = { state: "failed", message: "The search took too long. Please try again." };
    try {
      const found = await lookupNames(label, controller.signal, { registrar, all: true });
      next = "answers" in found ? { state: "done", ...found } : { state: "failed", message: found.message };
    } catch {
      // Reported as failed below.
    }
    window.clearTimeout(timer);
    if (running.current.get(label) !== controller) return;
    running.current.delete(label);
    setChecks((previous) => ({ ...previous, [label]: next }));
  }, [registrar]);

  const prices = useMemo<DomainPrices>(() => list.data?.currency === "RWF" ? Object.fromEntries(list.data.prices.map((item) => [item.extension, { first: item.registration_rwf, renewal: item.renewal_rwf }])) : {}, [list.data]);
  const extensions = catalog.data?.extensions ?? null;
  const sold = useMemo(() => extensions?.filter((item) => item.enabled).map((item) => item.extension) ?? null, [extensions]);
  const checkOf = (label: string): Check | undefined => checks[label];
  /** `searched` is the word whose search gave the answer. Suggestions differ from it, for example mybakery.com for bakery. */
  const line = (name: string, searched = splitDomain(name).label) => {
    const found = checks[searched];
    return lineOf(name, { answers: found?.state === "done" ? found.answers : undefined, checked: found !== undefined && found.state !== "checking", prices, sold });
  };

  return { settled, registrar, abilities, extensions, sold, line, check, checkOf, priceError: list.error, reloadPrices: list.reload };
}

export type Offers = ReturnType<typeof useOffers>;

/** Names can be sold while they wait in the cart, so every visit checks them again. */
export function useCartCheck(names: readonly string[], { settled, check, checkOf }: Offers) {
  const missing = settled ? [...new Set(names.map((name) => splitDomain(name).label))].filter((label) => !checkOf(label)).join(" ") : "";
  useEffect(() => {
    if (!missing) return;
    const timer = window.setTimeout(() => missing.split(" ").forEach((label) => void check(label)), 0);
    return () => window.clearTimeout(timer);
  }, [check, missing]);
}
