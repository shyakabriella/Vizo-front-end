"use client";

import { useSyncExternalStore } from "react";

import { splitDomain } from "./domain-names.ts";

const limit = 5;
const none: string[] = [];
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; names: string[] }>();
const keyFor = (user: number | string) => `vizo_domain_searches:${user}`;

/** Newest first, without doubles. Anything that is not a plain name is dropped. */
export function parseHistory(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? [...new Set(list.filter((item): item is string => typeof item === "string" && item.length <= 80 && splitDomain(item).valid && !/[\s/]/.test(item)))].slice(0, limit) : none;
  } catch {
    return none;
  }
}

function read(user: number | string): string[] {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(keyFor(user)); } catch { return cache.get(keyFor(user))?.names ?? none; }
  const known = cache.get(keyFor(user));
  if (known && known.raw === raw) return known.names;
  const names = parseHistory(raw);
  cache.set(keyFor(user), { raw, names });
  return names;
}

function write(user: number | string, names: string[]) {
  const raw = names.length ? JSON.stringify(names) : null;
  cache.set(keyFor(user), { raw, names });
  try { if (raw) window.localStorage.setItem(keyFor(user), raw); else window.localStorage.removeItem(keyFor(user)); } catch { /* The list then lasts for this page only. */ }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** Kept on this device and per account. Vizo does not send it anywhere. */
export const useSearchHistory = (user: number | string) => useSyncExternalStore(subscribe, () => read(user), () => none);
export const rememberSearch = (user: number | string, name: string) => write(user, parseHistory(JSON.stringify([name, ...read(user)])));
export const clearHistory = (user: number | string) => write(user, none);
