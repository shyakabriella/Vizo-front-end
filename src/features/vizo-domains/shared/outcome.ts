import axios from "axios";

import { DomainValidationError } from "../validation";

/**
 * "rejected": the server definitely refused, so nothing changed.
 * "uncertain": the change may have been applied. Read the server state before anything else.
 */
export function mutationOutcome(error: unknown): "rejected" | "uncertain" {
  if (error instanceof DomainValidationError) return error.phase === "response" ? "uncertain" : "rejected";
  if (axios.isAxiosError(error) && error.response) return error.response.status < 500 ? "rejected" : "uncertain";
  return "uncertain";
}

export function errorCode(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;
  const code = (error.response?.data as { error?: { code?: unknown } } | undefined)?.error?.code;
  return typeof code === "string" ? code : null;
}

export function errorStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? error.response?.status ?? null : null;
}
