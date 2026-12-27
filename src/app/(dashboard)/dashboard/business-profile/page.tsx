"use client";

import {
  Building2,
  CheckCircle2,
  LoaderCircle,
  Plus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { BusinessProfileForm } from "@/components/business-workspace/business-profile-form";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { getBusinessError, updateBusiness } from "@/services/business.service";
import type { BusinessForm } from "@/types/business";

export default function BusinessProfilePage() {
  const { selectedBusiness, isLoading, refreshBusinesses } =
    useBusinessWorkspace();

  const [success, setSuccess] = useState("");
  const [pageError, setPageError] = useState("");

  const initialValues = useMemo<BusinessForm>(
    () => ({
      business_type_id: selectedBusiness?.type?.id
        ? String(selectedBusiness.type.id)
        : "",
      name: selectedBusiness?.name ?? "",
      legal_name: selectedBusiness?.legal_name ?? "",
      description: selectedBusiness?.description ?? "",
      email: selectedBusiness?.email ?? "",
      phone: selectedBusiness?.phone ?? "",
      whatsapp: selectedBusiness?.whatsapp ?? "",
      website: selectedBusiness?.website ?? "",
      currency: selectedBusiness?.currency ?? "RWF",
      timezone: selectedBusiness?.timezone ?? "Africa/Kigali",
      default_language:
        selectedBusiness?.default_language === "fr" ||
        selectedBusiness?.default_language === "rw"
          ? selectedBusiness.default_language
          : "en",
    }),
    [selectedBusiness],
  );

  if (isLoading) {
    return (
      <div className="grid min-h-[55vh] place-items-center">
        <div className="text-center text-slate-500">
          <LoaderCircle
            className="mx-auto animate-spin text-blue-600"
            size={34}
          />
          <p className="mt-3 text-sm">Loading business profile...</p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
          <Building2 size={25} />
        </div>

        <h1 className="mt-5 text-2xl font-black text-slate-950">
          Create your first business
        </h1>

        <p className="mx-auto mt-2 max-w-lg leading-7 text-slate-500">
          You need a business profile before adding locations, services, media
          and visibility information.
        </p>

        <Link
          href="/dashboard/businesses/create"
          className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-blue-600 px-6 font-black text-white"
        >
          <Plus size={18} />
          Create business
        </Link>
      </div>
    );
  }

  async function save(form: BusinessForm) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setSuccess("");
      setPageError("");

      await updateBusiness(selectedBusiness.public_id, form);

      await refreshBusinesses();

      setSuccess("Business profile updated successfully.");
    } catch (error) {
      setPageError(
        getBusinessError(error, "Unable to update the business profile."),
      );

      throw error;
    }
  }

  return (
    <>
      {pageError ? (
        <div className="mx-auto mb-4 max-w-[1500px] rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-700">
          {pageError}
        </div>
      ) : null}

      <BusinessProfileForm
        key={selectedBusiness.public_id}
        title={`Edit ${selectedBusiness.name}`}
        description="Keep your business information accurate and consistent across your website, public Vizo profile, search engines and AI platforms."
        submitLabel="Save profile"
        initialValues={initialValues}
        onSubmit={save}
      />

      {success ? (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/30 px-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-success-title"
        >
          <button
            type="button"
            aria-label="Close confirmation"
            onClick={() => setSuccess("")}
            className="absolute inset-0 cursor-default"
          />

          <div className="relative z-10 w-full max-w-[390px] rounded-xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/10">
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Close"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>

            <div className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={22} />
            </div>

            <h2
              id="profile-success-title"
              className="mt-4 text-[18px] font-semibold text-slate-900"
            >
              Profile updated
            </h2>

            <p className="mt-2 text-[13px] leading-5 text-slate-500">
              Your business information was saved successfully.
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSuccess("")}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-indigo-500 px-5 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
