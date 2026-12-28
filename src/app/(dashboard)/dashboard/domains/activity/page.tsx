import type { Metadata } from "next";

import { DomainActivity } from "@/features/vizo-domains/customer/activity";

export const metadata: Metadata = { title: "Activity | Vizo Domains" };

export default function Page() {
  return <DomainActivity />;
}
