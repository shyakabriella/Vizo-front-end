import type { Metadata } from "next";
import { BookingsDashboard } from "@/features/bookings/dashboard";

export const metadata: Metadata = {
  title: "Bookings", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default function BookingWorkspace() {
  return <BookingsDashboard />;
}
