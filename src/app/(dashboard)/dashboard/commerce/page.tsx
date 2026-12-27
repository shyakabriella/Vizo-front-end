import type { Metadata } from "next";
import { CommerceDashboard } from "@/features/commerce/dashboard";

export const metadata: Metadata = {
  title: "Commerce", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default function CommercePage() {
  return <CommerceDashboard />;
}
