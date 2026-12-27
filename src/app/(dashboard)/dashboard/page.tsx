"use client";

import {
  ArrowRight,
  Building2,
  CircleAlert,
  Globe2,
  LoaderCircle,
  MapPin,
  Plus,
  RefreshCw,
  SearchCheck,
} from "lucide-react";
import Link from "next/link";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { useAuth } from "@/hooks/use-auth";
import type { Business } from "@/types/business";

function calculateCompleteness(
  business: Business,
): number {
  const values = [
    business.name,
    business.type?.name,
    business.description,
    business.email,
    business.phone,
    business.whatsapp,
    business.website,
    business.logo,
    business.cover_image,
  ];

  const completed = values.filter(
    (value) =>
      typeof value === "string" &&
      value.trim().length > 0,
  ).length;

  return Math.round(
    (completed / values.length) * 100,
  );
}

function ProgressRing({
  value,
}: {
  value: number;
}) {
  const radius = 54;
  const circumference =
    2 * Math.PI * radius;
  const offset =
    circumference -
    (value / 100) * circumference;

  return (
    <div className="relative size-40">
      <svg
        viewBox="0 0 128 128"
        className="size-full -rotate-90"
      >
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#eef0ff"
          strokeWidth="13"
        />

        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#6670e8"
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>

      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-2xl font-semibold text-slate-900">
            {value}%
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            Complete
          </p>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();

  const {
    businesses,
    selectedBusiness,
    isLoading,
    error,
    refreshBusinesses,
  } = useBusinessWorkspace();

  if (isLoading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle
          className="animate-spin text-indigo-500"
          size={28}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <CircleAlert
          className="mx-auto text-red-500"
          size={28}
        />

        <h1 className="mt-3 text-lg font-semibold text-slate-900">
          We could not load your businesses
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {error}
        </p>

        <button
          type="button"
          onClick={() =>
            void refreshBusinesses()
          }
          className="mt-5 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
          Business overview
        </p>

        <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-slate-900">
          Dashboard
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Welcome back, {user?.name}.
        </p>

        <div className="mt-8 rounded-xl border border-[#e4e7ef] bg-white p-8">
          <h2 className="text-base font-semibold text-slate-900">
            Create your first business
          </h2>

          <Link
            href="/dashboard/businesses/create"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-sm font-semibold text-white"
          >
            <Plus size={16} />
            Add business
          </Link>
        </div>
      </div>
    );
  }

  const completeness =
    calculateCompleteness(selectedBusiness);

  const published =
    selectedBusiness.status === "published";

  const websiteConnected =
    Boolean(selectedBusiness.website);

  const setupBars = [
    {
      label: "Profile",
      value: completeness,
    },
    {
      label: "Publication",
      value: published ? 100 : 25,
    },
    {
      label: "Website",
      value: websiteConnected ? 100 : 20,
    },
    {
      label: "Visibility",
      value: 100,
    },
  ];

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Business overview
          </p>

          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">
            Dashboard
          </h1>

          <p className="mt-1.5 text-[13px] text-slate-500">
            Welcome back, {user?.name}. Here is your overview for{" "}
            <span className="font-medium text-slate-700">
              {selectedBusiness.name}
            </span>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void refreshBusinesses()
          }
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#e4e7ef] bg-white px-4 text-xs font-semibold text-indigo-500 transition hover:bg-slate-50"
        >
          <RefreshCw size={14} />
          Refresh Data
        </button>
      </div>

      <section className="mt-8 overflow-hidden rounded-xl border border-[#e4e7ef] bg-white">
        <div className="grid lg:grid-cols-[2fr_1fr]">
          <div className="min-h-[430px] border-b border-[#e4e7ef] p-7 lg:border-b-0 lg:border-r">
            <div className="flex items-start justify-between gap-5">
              <div>
                <h2 className="text-[14px] font-semibold text-slate-800">
                  Business Readiness
                </h2>

                <p className="mt-2 text-[26px] font-semibold text-slate-900">
                  {completeness}% Complete
                </p>

                <p className="mt-2 text-xs font-medium text-emerald-500">
                  ↑ Tracking your business visibility progress
                </p>

                <p className="mt-5 text-xs text-slate-400">
                  Current setup status
                </p>
              </div>

              <Link
                href="/dashboard/visibility-audit"
                className="rounded-lg border border-[#e4e7ef] px-4 py-2 text-xs font-semibold text-indigo-500"
              >
                View Report
              </Link>
            </div>

            <div className="relative mt-8 h-[230px] border-b border-slate-100">
              <div className="absolute inset-0 flex flex-col justify-between">
                {Array.from({
                  length: 5,
                }).map((_, index) => (
                  <div
                    key={index}
                    className="border-t border-dashed border-slate-100"
                  />
                ))}
              </div>

              <div className="absolute inset-x-5 bottom-0 top-4 flex items-end justify-around gap-5">
                {setupBars.map((item) => (
                  <div
                    key={item.label}
                    className="flex h-full flex-1 flex-col items-center justify-end"
                  >
                    <div className="flex h-full items-end">
                      <div
                        className="w-7 rounded-t bg-indigo-500"
                        style={{
                          height: `${Math.max(
                            item.value,
                            5,
                          )}%`,
                        }}
                      />
                    </div>

                    <p className="mt-3 text-[11px] text-slate-400">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="min-h-[430px] p-7">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[14px] font-semibold text-slate-800">
                  Profile Completeness
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Based on your business information
                </p>
              </div>

              <Link
                href="/dashboard/business-profile"
                className="rounded-lg border border-[#e4e7ef] px-4 py-2 text-xs font-semibold text-indigo-500"
              >
                View Profile
              </Link>
            </div>

            <div className="mt-8 flex justify-center">
              <ProgressRing
                value={completeness}
              />
            </div>

            <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-indigo-500" />

                  <span className="text-xs font-semibold text-slate-600">
                    Profile
                  </span>
                </div>

                <p className="mt-1 pl-4 text-[11px] text-slate-400">
                  {completeness}%
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-emerald-400" />

                  <span className="text-xs font-semibold text-slate-600">
                    Publication
                  </span>
                </div>

                <p className="mt-1 pl-4 text-[11px] text-slate-400">
                  {published ? "Live" : "Not live"}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-cyan-400" />

                  <span className="text-xs font-semibold text-slate-600">
                    Website
                  </span>
                </div>

                <p className="mt-1 pl-4 text-[11px] text-slate-400">
                  {websiteConnected
                    ? "Connected"
                    : "Missing"}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-amber-400" />

                  <span className="text-xs font-semibold text-slate-600">
                    Visibility
                  </span>
                </div>

                <p className="mt-1 pl-4 text-[11px] text-slate-400">
                  Ready
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid border-t border-[#e4e7ef] lg:grid-cols-3">
          <div className="min-h-[220px] border-b border-[#e4e7ef] p-7 lg:border-b-0 lg:border-r">
            <h3 className="text-[14px] font-semibold text-slate-800">
              Publication
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Public business profile
            </p>

            <p className="mt-7 text-[26px] font-semibold text-slate-900">
              {published
                ? "Live"
                : "Not live"}
            </p>

            <p
              className={`mt-2 text-xs font-medium ${
                published
                  ? "text-emerald-500"
                  : "text-amber-500"
              }`}
            >
              {published
                ? "↑ Your business is publicly available"
                : "Profile still needs publishing"}
            </p>

            <Link
              href="/dashboard/publication"
              className="mt-7 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-500"
            >
              Manage publication
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="min-h-[220px] border-b border-[#e4e7ef] p-7 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-slate-800">
                Website & Visibility
              </h3>

              <Link
                href="/dashboard/visibility-audit"
                className="text-xs font-semibold text-indigo-500"
              >
                View all
              </Link>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Current online presence
            </p>

            <div className="mt-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="grid size-9 place-items-center rounded-full bg-indigo-50 text-indigo-500">
                  <Globe2 size={15} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Website
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    {websiteConnected
                      ? "Connected"
                      : "Not connected"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="grid size-9 place-items-center rounded-full bg-cyan-50 text-cyan-500">
                  <SearchCheck size={15} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Visibility audit
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Ready to review
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="min-h-[220px] p-7">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-slate-800">
                Quick Actions
              </h3>

              <Link
                href="/dashboard/business-profile"
                className="text-xs font-semibold text-indigo-500"
              >
                View Profile
              </Link>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Common business tasks
            </p>

            <div className="mt-6 space-y-3">
              <Link
                href="/dashboard/business-profile"
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-slate-50"
              >
                <div className="grid size-8 place-items-center rounded-full bg-indigo-50 text-indigo-500">
                  <Building2 size={14} />
                </div>

                <span className="text-xs font-semibold text-slate-700">
                  Edit business profile
                </span>
              </Link>

              <Link
                href="/dashboard/locations"
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-slate-50"
              >
                <div className="grid size-8 place-items-center rounded-full bg-amber-50 text-amber-500">
                  <MapPin size={14} />
                </div>

                <span className="text-xs font-semibold text-slate-700">
                  Manage locations
                </span>
              </Link>

              <Link
                href="/dashboard/website-connect"
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-slate-50"
              >
                <div className="grid size-8 place-items-center rounded-full bg-cyan-50 text-cyan-500">
                  <Globe2 size={14} />
                </div>

                <span className="text-xs font-semibold text-slate-700">
                  Connect website
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <p className="mt-5 text-right text-[11px] text-slate-400">
        {businesses.length}{" "}
        {businesses.length === 1
          ? "business"
          : "businesses"}{" "}
        in workspace
      </p>
    </div>
  );
}
