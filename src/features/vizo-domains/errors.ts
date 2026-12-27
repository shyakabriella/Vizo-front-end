import axios from "axios";
import { z } from "zod";
import { DomainValidationError } from "./validation";

const known: Record<string, string> = {
  record_conflict: "This record conflicts with one that already exists for the same name.",
  protected_name: "This name is reserved by Vizo or is not a valid record name.",
  root_cname: "The root of a domain cannot be a CNAME. Use the A or AAAA address from your hosting provider.",
  managed_by_website: "The root address is managed by your connected Vizo website. Disconnect the website first to use another host.",
  root_record_in_use: "This domain points to another website. Delete its root A or AAAA record in the DNS tab, then connect again.",
  dns_writes_disabled: "DNS changes are not enabled for this service yet.",
};

export function domainErrorMessage(error: unknown): string {

  if (error instanceof DomainValidationError) {
    return error.phase === "response"
      ? "The domain service returned invalid information. Verify the current transaction status before trying again."
      : "Some domain request information is invalid or missing.";
  }

  if (axios.isCancel(error)) {
    return "The request was cancelled.";
  }

  if (error instanceof z.ZodError) {
    return "The domain service returned invalid or unsupported data.";
  }

  if (!axios.isAxiosError(error)) {
    return "The domain request could not be completed.";
  }

  const code: unknown = error.response?.data?.error?.code;
  if (typeof code === "string" && Object.hasOwn(known, code)) return known[code];

  switch (error.response?.status) {
    case 400:
      return "Check the submitted domain information.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested domain resource was not found.";
    case 406:
      return "The domain API version is not supported.";
    case 409:
      return "The domain state has changed. Refresh and review before continuing.";
    case 413:
      return "The submitted information is too large.";
    case 422:
      return "Some submitted values are invalid. Please review them.";
    case 429:
      return "Too many requests. Please wait before trying again.";
    case 503:
      return "The domain service is currently unavailable.";
    default:
      return error.response
        ? "The domain service returned an unexpected response."
        : "The domain service could not be reached. Verify the current status before repeating a payment or registration.";
  }
}
