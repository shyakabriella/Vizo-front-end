import type { Tone } from "@/features/vizo-domains/shared/status";
import type { CloudStatus } from "@/services/cloud.service";

export const cloudStatus: Record<CloudStatus, { label: string; tone: Tone }> = {
  awaiting_payment: { label: "Waiting for payment", tone: "warning" },
  expired: { label: "Expired", tone: "neutral" },
  preparing: { label: "Preparing", tone: "info" },
  active: { label: "Active", tone: "success" },
  delayed: { label: "Delayed", tone: "warning" },
  refunded: { label: "Refunded", tone: "neutral" },
};
