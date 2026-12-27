import type { Metadata } from "next";
import { CustomerDashboard } from "@/features/customers/dashboard";

export const metadata: Metadata = {
  title: "Customers & commissions",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function CustomersPage() {
  if (process.env.NEXT_PUBLIC_VIZO_CUSTOMERS_ENABLED !== "true") {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border bg-white p-6">
        <h1 className="text-xl font-semibold text-slate-900">
          Customers &amp; commissions
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          This workspace is not currently available.
        </p>
      </div>
    );
  }

  return <CustomerDashboard />;
}
