import type { Tone } from "@/features/vizo-domains/shared/status";
import type { CloudServer, CloudStatus } from "@/services/cloud.service";

export const cloudStatus: Record<CloudStatus, { label: string; tone: Tone }> = {
  awaiting_payment: { label: "Waiting for payment", tone: "warning" },
  expired: { label: "Expired", tone: "neutral" },
  preparing: { label: "Preparing", tone: "info" },
  active: { label: "Active", tone: "success" },
  completed: { label: "Paid", tone: "success" },
  delayed: { label: "Delayed", tone: "warning" },
  refunded: { label: "Refunded", tone: "neutral" },
};

export const day = (value: string) => new Date(value).toLocaleDateString("en-GB", { dateStyle: "medium" });

export function serverBadge(server: CloudServer): { label: string; tone: Tone } {
  if (server.status === "suspended") return { label: "Stopped, not paid", tone: "danger" };
  if (server.installing) return { label: "Installing", tone: "info" };
  return { running: { label: "Running", tone: "success" as const }, stopped: { label: "Stopped", tone: "neutral" as const }, changing: { label: "Changing", tone: "info" as const } }[server.power];
}
