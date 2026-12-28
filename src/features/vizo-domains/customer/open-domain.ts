"use client";

import { useSyncExternalStore } from "react";

import type { SectionKey } from "./workspace-nav";

/** The domain page shares its loaded name with the sidebar and breadcrumb, so nothing is requested twice. */
export type OpenDomain = { id: number; name: string; sections: readonly SectionKey[] };

let current: OpenDomain | null = null;
const listeners = new Set<() => void>();

export function publishDomain(value: OpenDomain | null) {
  current = value;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOpenDomain(): OpenDomain | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
