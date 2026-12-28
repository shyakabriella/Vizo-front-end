"use client";

import { useSyncExternalStore } from "react";

import { cartCheckout, domainsEnabled, safeReturnPath } from "./purchase";

const subscribe = () => () => {};
const read = () => {
  const next = new URLSearchParams(window.location.search).get("next");
  if (next === cartCheckout) return cartCheckout;
  return domainsEnabled ? safeReturnPath(next) : null;
};

/** The validated return address of a sign-in or registration page. */
export function useReturnPath(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
