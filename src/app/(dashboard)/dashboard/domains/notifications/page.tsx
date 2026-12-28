import type { Metadata } from "next";

import { DomainNotifications } from "@/features/vizo-domains/customer/notifications";

export const metadata: Metadata = { title: "Notifications | Vizo Domains" };

export default function Page() {
  return <DomainNotifications />;
}
