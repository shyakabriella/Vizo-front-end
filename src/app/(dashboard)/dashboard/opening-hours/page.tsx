"use client";

import {
  Building2,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Save,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { WeeklyHoursEditor } from "@/components/business-workspace/weekly-hours-editor";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { getBusinessLocations } from "@/services/business-location.service";
import {
  getOpeningHours,
  getOpeningHoursError,
  saveOpeningHours,
} from "@/services/opening-hour.service";
import type { BusinessLocation } from "@/types/business-location";
import type { OpeningDay } from "@/types/opening-hour";

const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function defaultSchedule(): OpeningDay[] {
  return dayNames.map(
    (dayName, dayOfWeek) => ({
      day_of_week: dayOfWeek,
      day_name: dayName,
      is_closed: dayOfWeek === 0,
      periods:
        dayOfWeek === 0
          ? []
          : [
              {
                opens_at: "08:00",
                closes_at: "18:00",
              },
            ],
    }),
  );
}

function validateSchedule(
  days: OpeningDay[],
): string | null {
  if (days.length !== 7) {
    return "All seven days are required.";
  }

  for (const day of days) {
    if (
      !day.is_closed &&
      day.periods.length === 0
    ) {
      return `${day.day_name} must have at least one opening period.`;
    }

    if (
      day.is_closed &&
      day.periods.length > 0
    ) {
      return `${day.day_name} is closed and cannot contain opening periods.`;
    }

    for (const period of day.periods) {
      if (
        !period.opens_at ||
        !period.closes_at
      ) {
        return `Complete all opening and closing times for ${day.day_name}.`;
      }

      if (
        period.opens_at ===
        period.closes_at
      ) {
        return `${day.day_name} opening and closing times must be different.`;
      }
    }
  }

  return null;
}

export default function OpeningHoursPage() {
  const {
    selectedBusiness,
    isLoading: loadingBusiness,
  } = useBusinessWorkspace();

  const [locations, setLocations] =
    useState<BusinessLocation[]>([]);

  const [
    selectedLocationId,
    setSelectedLocationId,
  ] = useState("");

  const [days, setDays] =
    useState<OpeningDay[]>(
      defaultSchedule(),
    );

  const [
    loadingLocations,
    setLoadingLocations,
  ] = useState(true);

  const [loadingHours, setLoadingHours] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const selectedLocation = useMemo(
    () =>
      locations.find(
        (location) =>
          location.public_id ===
          selectedLocationId,
      ) ?? null,
    [locations, selectedLocationId],
  );

  const loadLocations =
    useCallback(async () => {
      if (!selectedBusiness) {
        setLocations([]);
        setSelectedLocationId("");
        setLoadingLocations(false);
        return;
      }

      try {
        setLoadingLocations(true);
        setError("");

        const results =
          await getBusinessLocations(
            selectedBusiness.public_id,
          );

        setLocations(results);

        const mainLocation =
          results.find(
            (location) =>
              location.is_main,
          ) ?? results[0];

        setSelectedLocationId(
          mainLocation?.public_id ?? "",
        );
      } catch (requestError) {
        setError(
          getOpeningHoursError(
            requestError,
            "Unable to load business locations.",
          ),
        );
      } finally {
        setLoadingLocations(false);
      }
    }, [selectedBusiness]);

  const loadHours =
    useCallback(async () => {
      if (
        !selectedBusiness ||
        !selectedLocationId
      ) {
        setDays(defaultSchedule());
        return;
      }

      try {
        setLoadingHours(true);
        setError("");
        setMessage("");

        const schedule =
          await getOpeningHours(
            selectedBusiness.public_id,
            selectedLocationId,
          );

        const hasSavedHours =
          schedule.some(
            (day) =>
              !day.is_closed ||
              day.periods.length > 0,
          );

        setDays(
          hasSavedHours
            ? schedule
            : defaultSchedule(),
        );
      } catch (requestError) {
        setError(
          getOpeningHoursError(
            requestError,
            "Unable to load opening hours.",
          ),
        );
      } finally {
        setLoadingHours(false);
      }
    }, [
      selectedBusiness,
      selectedLocationId,
    ]);

  useEffect(() => {
    const initialLoad =
      window.setTimeout(() => {
        void loadLocations();
      }, 0);

    return () => {
      window.clearTimeout(initialLoad);
    };
  }, [loadLocations]);

  useEffect(() => {
    const hoursLoad =
      window.setTimeout(() => {
        void loadHours();
      }, 0);

    return () => {
      window.clearTimeout(hoursLoad);
    };
  }, [loadHours]);

  async function save() {
    if (
      !selectedBusiness ||
      !selectedLocationId
    ) {
      return;
    }

    const validationError =
      validateSchedule(days);

    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response =
        await saveOpeningHours(
          selectedBusiness.public_id,
          selectedLocationId,
          days,
        );

      setDays(response.data.days);

      setMessage(
        response.message ??
          "Opening hours saved successfully.",
      );
    } catch (requestError) {
      setError(
        getOpeningHoursError(
          requestError,
          "Unable to save opening hours.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  if (loadingBusiness) {
    return (
      <div className="grid min-h-[55vh] place-items-center">
        <LoaderCircle
          className="animate-spin text-indigo-500"
          size={28}
        />
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center">
        <Building2
          className="mx-auto text-indigo-500"
          size={30}
        />

        <h1 className="mt-4 text-[18px] font-semibold text-slate-900">
          Create a business first
        </h1>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
          Opening hours
        </p>

        <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-slate-900">
          Weekly business hours
        </h1>

        <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">
          Tell customers, search engines and AI assistants when each location is open.
        </p>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
          {error}
        </div>
      ) : null}

      {loadingLocations ||
      loadingHours ? (
        <div className="mt-5 grid min-h-60 place-items-center rounded-xl border border-[#e2e5ed] bg-white">
          <div className="text-center text-slate-400">
            <LoaderCircle
              className="mx-auto animate-spin text-indigo-500"
              size={26}
            />

            <p className="mt-3 text-[12px]">
              Loading schedule...
            </p>
          </div>
        </div>
      ) : locations.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <MapPin
            className="mx-auto text-indigo-500"
            size={28}
          />

          <h2 className="mt-3 text-[16px] font-semibold text-slate-900">
            Add a location first
          </h2>

          <p className="mt-1 text-[12px] text-slate-500">
            Opening hours must belong to a business location.
          </p>
        </div>
      ) : (
        <section className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#edf0f5] px-5 py-4 lg:flex-row lg:items-end lg:justify-between">
            <label className="block w-full max-w-xl">
              <span className="text-[11px] font-semibold text-slate-500">
                Business location
              </span>

              <div className="relative mt-1.5">
                <MapPin
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400"
                  size={14}
                />

                <select
                  value={selectedLocationId}
                  disabled={loadingLocations}
                  onChange={(event) =>
                    setSelectedLocationId(
                      event.target.value,
                    )
                  }
                  className="h-10 w-full appearance-none rounded-lg border border-[#dfe3ec] bg-white pl-9 pr-3 text-[12px] font-medium text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                >
                  {locations.map(
                    (location) => (
                      <option
                        key={
                          location.public_id
                        }
                        value={
                          location.public_id
                        }
                      >
                        {location.name}
                        {location.is_main
                          ? " — Main"
                          : ""}
                      </option>
                    ),
                  )}
                </select>
              </div>

              {selectedLocation ? (
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Editing{" "}
                  <span className="font-medium text-slate-600">
                    {selectedLocation.name}
                  </span>
                </p>
              ) : null}
            </label>

            <button
              type="button"
              disabled={
                saving ||
                !selectedLocationId
              }
              onClick={() =>
                void save()
              }
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-[11px] font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle
                  className="animate-spin"
                  size={14}
                />
              ) : (
                <Save size={14} />
              )}

              {saving
                ? "Saving..."
                : "Save opening hours"}
            </button>
          </div>

          <WeeklyHoursEditor
            days={days}
            disabled={saving}
            onChange={setDays}
          />
        </section>
      )}

      {message ? (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/30 px-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opening-hours-success"
        >
          <button
            type="button"
            aria-label="Close confirmation"
            onClick={() =>
              setMessage("")
            }
            className="absolute inset-0 cursor-default"
          />

          <div className="relative z-10 w-full max-w-[390px] rounded-xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/10">
            <button
              type="button"
              onClick={() =>
                setMessage("")
              }
              aria-label="Close"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>

            <div className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={22} />
            </div>

            <h2
              id="opening-hours-success"
              className="mt-4 text-[18px] font-semibold text-slate-900"
            >
              Opening hours updated
            </h2>

            <p className="mt-2 text-[13px] leading-5 text-slate-500">
              {message}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setMessage("")
                }
                className="inline-flex h-9 items-center justify-center rounded-lg bg-indigo-500 px-5 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
