"use client";

import {
  Building2,
  CheckCircle2,
  ExternalLink,
  LoaderCircle,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Truck,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { LocationFormModal } from "@/components/business-workspace/location-form-modal";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  createBusinessLocation,
  deleteBusinessLocation,
  getBusinessLocations,
  getLocationError,
  getLocationFieldErrors,
  updateBusinessLocation,
} from "@/services/business-location.service";
import type {
  BusinessLocation,
  BusinessLocationForm,
} from "@/types/business-location";

function formatAddress(location: BusinessLocation): string {
  return [
    location.address.street_address,
    location.address.village,
    location.address.cell,
    location.address.sector,
    location.address.district,
    location.address.city,
    location.address.province,
    location.address.country,
  ]
    .filter(Boolean)
    .join(", ");
}

export default function LocationsPage() {
  const { selectedBusiness, isLoading: loadingBusiness } =
    useBusinessWorkspace();

  const [locations, setLocations] = useState<BusinessLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<BusinessLocation | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const loadLocations = useCallback(async () => {
    if (!selectedBusiness) {
      setLocations([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const results = await getBusinessLocations(selectedBusiness.public_id);

      setLocations(results);
    } catch (requestError) {
      setError(
        getLocationError(requestError, "Unable to load business locations."),
      );
    } finally {
      setLoading(false);
    }
  }, [selectedBusiness]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadLocations();
    }, 0);

    return () => {
      window.clearTimeout(initialLoad);
    };
  }, [loadLocations]);

  function openCreate() {
    setEditing(null);
    setFieldErrors({});
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function openEdit(location: BusinessLocation) {
    setEditing(location);
    setFieldErrors({});
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) {
      return;
    }

    setModalOpen(false);
    setEditing(null);
    setFieldErrors({});
  }

  async function saveLocation(form: BusinessLocationForm) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");
      setFieldErrors({});

      const response = editing
        ? await updateBusinessLocation(
            selectedBusiness.public_id,
            editing.public_id,
            form,
          )
        : await createBusinessLocation(selectedBusiness.public_id, form);

      setMessage(
        response.message ??
          (editing
            ? "Location updated successfully."
            : "Location created successfully."),
      );

      setModalOpen(false);
      setEditing(null);
      await loadLocations();
    } catch (requestError) {
      setFieldErrors(getLocationFieldErrors(requestError));

      setError(getLocationError(requestError, "Unable to save the location."));
    } finally {
      setSaving(false);
    }
  }

  async function removeLocation(location: BusinessLocation) {
    if (!selectedBusiness) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${location.name}"? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(location.public_id);
      setError("");
      setMessage("");

      const response = await deleteBusinessLocation(
        selectedBusiness.public_id,
        location.public_id,
      );

      setMessage(response.message);
      await loadLocations();
    } catch (requestError) {
      setError(
        getLocationError(requestError, "Unable to delete the location."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (loadingBusiness) {
    return (
      <div className="grid min-h-[55vh] place-items-center">
        <LoaderCircle className="animate-spin text-blue-600" size={34} />
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <Building2 className="mx-auto text-blue-600" size={36} />
        <h1 className="mt-4 text-2xl font-black text-slate-950">
          Create a business first
        </h1>
        <p className="mt-2 text-slate-500">
          A business is required before adding locations.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Business locations
          </p>

          <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-slate-900">
            Locations for {selectedBusiness.name}
          </h1>

          <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">
            Manage branches, addresses, map coordinates and location contact
            information.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
        >
          <Plus size={18} />
          Add location
        </button>
      </div>

      {message ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 size={18} />
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <section className="mt-6 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="border-b border-[#edf0f5] px-5 py-3.5">
          <h2 className="text-[13px] font-semibold text-slate-800">
            Location summary
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Current branch and delivery coverage.
          </p>
        </div>

        <div className="grid sm:grid-cols-3">
          <div className="px-5 py-4">
            <p className="text-[11px] text-slate-400">
              Total locations
            </p>
            <p className="mt-1 text-[24px] font-semibold text-slate-900">
              {locations.length}
            </p>
          </div>

          <div className="border-t border-[#edf0f5] px-5 py-4 sm:border-l sm:border-t-0">
            <p className="text-[11px] text-slate-400">
              Active locations
            </p>
            <p className="mt-1 text-[24px] font-semibold text-emerald-500">
              {locations.filter((location) => location.is_active).length}
            </p>
          </div>

          <div className="border-t border-[#edf0f5] px-5 py-4 sm:border-l sm:border-t-0">
            <p className="text-[11px] text-slate-400">
              Delivery locations
            </p>
            <p className="mt-1 text-[24px] font-semibold text-indigo-500">
              {locations.filter((location) => location.offers_delivery).length}
            </p>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="mt-5 grid min-h-52 place-items-center rounded-xl border border-[#e2e5ed] bg-white">
          <div className="text-center text-slate-500">
            <LoaderCircle
              className="mx-auto animate-spin text-indigo-500"
              size={30}
            />
            <p className="mt-3 text-sm">Loading locations...</p>
          </div>
        </div>
      ) : locations.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto grid size-10 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
            <MapPinned size={25} />
          </div>

          <h2 className="mt-4 text-[16px] font-semibold text-slate-900">
            No locations added
          </h2>

          <p className="mx-auto mt-1.5 max-w-lg text-[13px] leading-5 text-slate-500">
            Add the main location where customers can find{" "}
            {selectedBusiness.name}.
          </p>

          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white"
          >
            <Plus size={17} />
            Add first location
          </button>
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          {locations.map((location) => {
            const address = formatAddress(location);

            return (
              <article
                key={location.public_id}
                className="border-b border-[#edf0f5] p-5 last:border-b-0"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
                      <MapPin size={16} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[14px] font-semibold text-slate-900">
                          {location.name}
                        </h2>

                        {location.is_main ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600">
                            <Star size={12} fill="currentColor" />
                            Main
                          </span>
                        ) : null}

                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            location.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {location.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[12px] leading-5 text-slate-500">
                        {address || "Address not added"}
                      </p>
                    </div>
                  </div>

                </div>

                <div className="mt-4 grid gap-x-8 gap-y-3 border-t border-[#edf0f5] pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Phone
                    </p>
                    <p className="mt-1 text-[12px] font-medium text-slate-700">
                      {location.phone ?? "Not added"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Delivery
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-[12px] font-medium text-slate-700">
                      <Truck size={15} />
                      {location.offers_delivery ? "Available" : "Not available"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#edf0f5] pt-4">
                  <button
                    type="button"
                    onClick={() => openEdit(location)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-500"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  {location.google_maps_url ? (
                    <a
                      href={location.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-500"
                    >
                      <ExternalLink size={15} />
                      Open map
                    </a>
                  ) : null}

                  <button
                    type="button"
                    disabled={deletingId === location.public_id}
                    onClick={() => void removeLocation(location)}
                    className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-[11px] font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === location.public_id ? (
                      <LoaderCircle className="animate-spin" size={15} />
                    ) : (
                      <Trash2 size={15} />
                    )}
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && locations.length > 0 ? (
        <button
          type="button"
          onClick={() => void loadLocations()}
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-600"
        >
          <RefreshCw size={16} />
          Refresh locations
        </button>
      ) : null}

      {modalOpen ? (
        <LocationFormModal
          key={editing?.public_id ?? "new"}
          location={editing}
          saving={saving}
          errors={fieldErrors}
          onClose={closeModal}
          onSave={saveLocation}
        />
      ) : null}
    </div>
  );
}
