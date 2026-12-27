import Link from "next/link";
import ExistingDashboard from "./existing-dashboard";

export default function AdminPage() {
  return (
    <>
      <div className="flex justify-end border-b bg-white px-5 py-3">
        <Link
          href="/admin/platform"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Platform operations
        </Link>
      </div>
      <ExistingDashboard />
    </>
  );
}
