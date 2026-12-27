"use client";

import { useSyncExternalStore } from "react";

import { domainsEnabled, safeReturnPath } from "./purchase";

const subscribe = () => () => {};
const read = () => domainsEnabled ? safeReturnPath(new URLSearchParams(window.location.search).get("next")) : null;

/** The validated return address of a sign-in or registration page. */
export function useReturnPath(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
