import type { Metadata } from "next";

import { AccountSecurity } from "@/features/vizo-domains/customer/account-security";

export const metadata: Metadata = { title: "Security | Vizo Domains" };

export default function Page() {
  return <AccountSecurity />;
}
