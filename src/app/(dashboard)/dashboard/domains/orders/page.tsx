import type { Metadata } from "next";
import { DomainOrders } from "@/features/vizo-domains/customer/domain-orders";

export const metadata: Metadata = {
  title: "Domain Orders | Vizo",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DomainOrdersPage() {
  return <DomainOrders />;
}
