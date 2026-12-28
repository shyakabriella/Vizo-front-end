import { messageText } from "@/features/vizo-domains/shared/status";
import type { NotificationData, VizoNotification } from "@/types/notification";

export type NotificationWorkspace = "admin" | "dashboard";

function stringValue(data: NotificationData, key: string): string | null {
  const value = data[key];

  if (typeof value === "string" && value.trim()) {
    return value;
  }

  return null;
}

export function notificationTitle(notification: VizoNotification): string {
  const data = notification.data;

  const explicitTitle =
    stringValue(data, "title") ?? stringValue(data, "subject");

  if (explicitTitle) {
    return explicitTitle;
  }

  const notificationType = stringValue(data, "type") ?? notification.type;

  const titles: Record<string, string> = {
    advertising_campaign_submitted: "Advertising campaign awaiting review",
    advertising_campaign_status_changed: "Advertising campaign updated",
    manual_payment_submitted: "Payment awaiting review",
    payment_succeeded: "Payment approved",
    payment_failed: "Payment rejected or failed",
    support_ticket_created: "New support ticket",
    support_ticket_reply: "New support reply",
    support_ticket_assigned: "Support ticket assigned",
    subscription_invoice_created: "New invoice created",
    invoice_overdue: "Invoice overdue",
    subscription_trial_started: "Subscription trial started",
    subscription_cancellation_scheduled: "Subscription cancellation scheduled",
  };

  if (notificationType === "advertising_campaign_status_changed") {
    const status = stringValue(data, "status");

    const advertisingTitles: Record<string, string> = {
      approved: "Advertising campaign approved",
      rejected: "Advertising campaign needs changes",
      scheduled: "Advertising campaign scheduled",
      active: "Advertising campaign is active",
      paused: "Advertising campaign paused",
      completed: "Advertising campaign completed",
      cancelled: "Advertising campaign cancelled",
    };

    if (status && advertisingTitles[status]) {
      return advertisingTitles[status];
    }
  }

  return (
    titles[notificationType] ??
    notificationType
      .replace("Notification", "")
      .replaceAll("_", " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
  );
}

export function notificationDescription(
  notification: VizoNotification,
): string {
  const data = notification.data;

  const explicitMessage =
    stringValue(data, "message") ?? stringValue(data, "description");

  if (explicitMessage) {
    return notification.type === "domain.transactional" ? messageText(explicitMessage) : explicitMessage;
  }

  const business = stringValue(data, "business_name");
  const reference =
    stringValue(data, "reference") ??
    stringValue(data, "ticket_reference") ??
    stringValue(data, "invoice_number");

  if (business && reference) {
    return `${business} · ${reference}`;
  }

  if (business) {
    return business;
  }

  if (reference) {
    return reference;
  }

  return "You have a new Vizo notification.";
}

export function notificationHref(
  notification: VizoNotification,
  workspace: NotificationWorkspace = "admin",
): string {
  const dataType = stringValue(notification.data, "type") ?? notification.type;
  const domainOrder = stringValue(notification.data, "order");

  if (notification.type === "domain.transactional" && domainOrder && /^[0-9a-f-]{36}$/.test(domainOrder)) {
    return `/${workspace}/domains/orders/${domainOrder}`;
  }

  const domainPage = stringValue(notification.data, "action_url");
  if (notification.type === "domain.provider" && domainPage && /^\/admin\/domains\/[a-z0-9/-]{1,80}$/.test(domainPage)) {
    return domainPage;
  }

  if (
    dataType.includes("advertising_campaign") ||
    notification.data.campaign_id
  ) {
    return workspace === "admin"
      ? "/admin/advertising"
      : "/dashboard/advertising";
  }

  if (dataType.includes("support") || notification.data.ticket_id) {
    return workspace === "admin" ? "/admin/support" : "/dashboard/support";
  }

  if (
    dataType.includes("invoice") ||
    dataType.includes("payment") ||
    dataType.includes("subscription")
  ) {
    return workspace === "admin" ? "/admin/billing" : "/dashboard/billing";
  }

  if (notification.data.business_id) {
    return workspace === "admin"
      ? "/admin/businesses"
      : "/dashboard/business-profile";
  }

  return workspace === "admin"
    ? "/admin/notifications"
    : "/dashboard/notifications";
}
