"use client";

import { useSyncExternalStore } from "react";

import { domainExtensions, splitDomain } from "./domain-names.ts";

const key = "vizo_domain_cart";
export const cartLimit = 10;
const none: string[] = [];
let raw: string | null = null;
let names: string[] = none;
const listeners = new Set<() => void>();

/** Only names are stored. Prices always come from the site, never from the browser. */
export function parseCart(value: string | null): string[] {
  try {
    const list: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(list)) return none;
    const valid = list.filter((name): name is string => {
      if (typeof name !== "string") return false;
      const { label, ending, valid } = splitDomain(name);
      return valid && ending !== null && domainExtensions.includes(ending) && `${label}.${ending}` === name;
    });
    return [...new Set(valid)].slice(0, cartLimit);
  } catch {
    return none;
  }
}

function read(): string[] {
  let value: string | null = null;
  try {
    value = window.localStorage.getItem(key);
  } catch {
    return names;
  }
  if (value !== raw) [raw, names] = [value, parseCart(value)];
  return names;
}

function write(next: string[]) {
  names = next;
  raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // Private windows may block storage; the cart then lasts for this page only.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const useCart = () => useSyncExternalStore(subscribe, read, () => none);
export const addToCart = (name: string) => write([...new Set([...read(), name])].slice(0, cartLimit));
export const removeFromCart = (name: string) => write(read().filter((item) => item !== name));
export const rwf = (amount: number) => `${new Intl.NumberFormat("en-RW").format(amount)} RWF`;
