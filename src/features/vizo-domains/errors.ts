import axios from "axios";
import { z } from "zod";
import { DomainValidationError } from "./validation";

const known: Record<string, string> = {
  expired_quote: "The price of this order has expired or is about to. You were not charged. Search again to get a new price.",
  amount_changed: "The amount changed. Reload the page and check it again. You were not charged.",
  not_waiting: "This order is no longer waiting. Somebody already registered or refunded it.",
  refund_reference_required: "Send the money back first, then enter the reference of that transfer.",
  record_conflict: "This record conflicts with one that already exists for the same name.",
  protected_name: "This name is reserved by Vizo or is not a valid record name.",
  root_cname: "The root of a domain cannot be a CNAME. Use the A or AAAA address from your hosting provider.",
  managed_by_website: "The root address is managed by your connected Vizo website. Disconnect the website first to use another host.",
  root_record_in_use: "This domain points to another website. Delete its root A or AAAA record in the DNS tab, then connect again.",
  dns_writes_disabled: "DNS changes are not enabled for this service yet.",
  registrar_funds: "Vizo cannot take new domain orders at this moment. You were not charged. Please try again later.",
  too_many_checkouts: "You have several unpaid orders open. Pay one of them, or wait until they expire, then try again.",
  existing_renewal: "A renewal order for this domain is already open. Continue with it on the Domain orders page.",
  existing_change: "Another change for this domain is still in progress. Wait until it is confirmed.",
  unsupported_operation: "The registrar of this domain does not support this action here. Contact Vizo support.",
  password_incorrect: "The password is not correct. If you normally sign in with Google, first create a password with \"Forgot password\" on the sign-in page.",
  transfer_code_required: "Enter the transfer code from your current registrar.",
  already_at_vizo: "This domain is already at Vizo.",
  two_nameservers_required: "Enter at least two different nameservers.",
  invalid_nameserver: "One of the nameservers is not a valid name. Use names such as ns1.example.com, not numbers or links.",
  nameserver_inside_domain: "Nameservers inside this same domain cannot be set here. Contact Vizo support.",
  not_retryable: "The registrar does not confirm that this order can be opened again. Check it with the registrar first.",
  too_early: "Wait at least 30 minutes after the order was sent, so a late registrar answer cannot be missed.",
  refund_open: "A refund is already open for this order.",
  no_approved_price: "Vizo has no approved price for this extension yet. Choose another extension or contact Vizo.",
  price_review: "Vizo is reviewing the price of this extension. You were not charged. Please try again later.",
  extension_blocked: "This extension is not sold through the current registrar.",
  margin_too_low: "One of these prices leaves less than the minimum margin. Make a new proposal with a higher price.",
  stale_costs: "The registrar costs in this proposal are more than 24 hours old. Make a new proposal.",
  already_decided: "Someone already decided about this price. Reload the page.",
  fx_unavailable: "Enter an exchange rate, or record a current one below.",
  costs_required: "This registrar does not list its costs. Enter them by hand.",
  cost_unavailable: "The registrar gave no normal USD price for this extension.",
  lookup_disabled: "Reading from the registrar is switched off on the server. You can enter the costs by hand.",
  invalid_promotion: "The promotion price must be lower than the normal price, and it must end after it starts.",
  registrar_credentials: "The registrar refused the sign-in details on the server.",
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
