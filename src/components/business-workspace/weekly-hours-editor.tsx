"use client";

import {
  Copy,
  Plus,
  Trash2,
} from "lucide-react";

import type { OpeningDay } from "@/types/opening-hour";

interface WeeklyHoursEditorProps {
  days: OpeningDay[];
  disabled?: boolean;
  onChange: (days: OpeningDay[]) => void;
}

const orderedDays = [1, 2, 3, 4, 5, 6, 0];

export function WeeklyHoursEditor({
  days,
  disabled = false,
  onChange,
}: WeeklyHoursEditorProps) {
  function updateDay(
    dayOfWeek: number,
    updater: (day: OpeningDay) => OpeningDay,
  ) {
    onChange(
      days.map((day) =>
        day.day_of_week === dayOfWeek
          ? updater(day)
          : day,
      ),
    );
  }

  function toggleDay(day: OpeningDay) {
    updateDay(day.day_of_week, (current) => {
      if (current.is_closed) {
        return {
          ...current,
          is_closed: false,
          periods:
            current.periods.length > 0
              ? current.periods
              : [
                  {
                    opens_at: "08:00",
                    closes_at: "18:00",
                  },
                ],
        };
      }

      return {
        ...current,
        is_closed: true,
        periods: [],
      };
    });
  }

  function updatePeriod(
    day: OpeningDay,
    periodIndex: number,
    field: "opens_at" | "closes_at",
    value: string,
  ) {
    updateDay(day.day_of_week, (current) => ({
      ...current,
      periods: current.periods.map(
        (period, index) =>
          index === periodIndex
            ? {
                ...period,
                [field]: value,
              }
            : period,
      ),
    }));
  }

  function addPeriod(day: OpeningDay) {
    updateDay(day.day_of_week, (current) => ({
      ...current,
      is_closed: false,
      periods: [
        ...current.periods,
        {
          opens_at: "09:00",
          closes_at: "17:00",
        },
      ],
    }));
  }

  function removePeriod(
    day: OpeningDay,
    periodIndex: number,
  ) {
    updateDay(day.day_of_week, (current) => {
      const periods = current.periods.filter(
        (_, index) => index !== periodIndex,
      );

      return {
        ...current,
        periods,
        is_closed: periods.length === 0,
      };
    });
  }

  function copyMondayToWeekdays() {
    const monday = days.find(
      (day) => day.day_of_week === 1,
    );

    if (!monday) {
      return;
    }

    onChange(
      days.map((day) => {
        if (
          day.day_of_week < 2 ||
          day.day_of_week > 5
        ) {
          return day;
        }

        return {
          ...day,
          is_closed: monday.is_closed,
          periods: monday.periods.map(
            (period) => ({
              ...period,
            }),
          ),
        };
      }),
    );
  }

  const visibleDays = orderedDays
    .map((dayOfWeek) =>
      days.find(
        (day) =>
          day.day_of_week === dayOfWeek,
      ),
    )
    .filter(
      (day): day is OpeningDay =>
        Boolean(day),
    );

  return (
    <div>
      {/* Schedule header */}
      <div className="flex flex-col gap-3 border-b border-[#edf0f5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[14px] font-semibold text-slate-900">
            Weekly schedule
          </h2>

          <p className="mt-0.5 text-[11px] text-slate-400">
            Configure the regular operating hours for this location.
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={copyMondayToWeekdays}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-indigo-500 disabled:opacity-50"
        >
          <Copy size={13} />
          Copy Monday to weekdays
        </button>
      </div>

      {/* Desktop column labels */}
      <div className="hidden grid-cols-[130px_90px_minmax(0,1fr)_115px] border-b border-[#edf0f5] bg-slate-50/60 px-5 py-2.5 lg:grid">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Day
        </span>

        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Status
        </span>

        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Business hours
        </span>

        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Action
        </span>
      </div>

      {/* Schedule rows */}
      <div className="divide-y divide-[#edf0f5]">
        {visibleDays.map((day) => (
          <div
            key={day.day_of_week}
            className="px-5 py-3"
          >
            <div className="grid gap-3 lg:grid-cols-[130px_90px_minmax(0,1fr)_115px] lg:items-start">
              {/* Day */}
              <div className="flex items-center justify-between lg:block">
                <div>
                  <p className="text-[13px] font-semibold text-slate-800">
                    {day.day_name}
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-400 lg:hidden">
                    Business hours
                  </p>
                </div>

                <span
                  className={`lg:hidden rounded-md px-2 py-1 text-[10px] font-semibold ${
                    day.is_closed
                      ? "bg-slate-100 text-slate-500"
                      : "bg-emerald-50 text-emerald-600"
                  }`}
                >
                  {day.is_closed
                    ? "Closed"
                    : "Open"}
                </span>
              </div>

              {/* Status */}
              <div className="hidden lg:block">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    toggleDay(day)
                  }
                  className={`inline-flex h-8 min-w-[72px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition disabled:opacity-50 ${
                    day.is_closed
                      ? "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      : "border-emerald-100 bg-emerald-50 text-emerald-600"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      day.is_closed
                        ? "bg-slate-300"
                        : "bg-emerald-500"
                    }`}
                  />

                  {day.is_closed
                    ? "Closed"
                    : "Open"}
                </button>
              </div>

              {/* Hours */}
              <div className="min-w-0">
                {day.is_closed ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      toggleDay(day)
                    }
                    className="flex h-9 w-full items-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 text-left text-[11px] text-slate-400 transition hover:border-indigo-200 hover:text-indigo-500 disabled:opacity-50"
                  >
                    Closed all day — click to add opening hours
                  </button>
                ) : (
                  <div className="space-y-2">
                    {day.periods.map(
                      (period, periodIndex) => (
                        <div
                          key={periodIndex}
                          className="grid grid-cols-[minmax(0,1fr)_22px_minmax(0,1fr)_34px] items-center gap-2"
                        >
                          <input
                            type="time"
                            disabled={disabled}
                            value={period.opens_at}
                            onChange={(event) =>
                              updatePeriod(
                                day,
                                periodIndex,
                                "opens_at",
                                event.target.value,
                              )
                            }
                            className="h-9 min-w-0 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[12px] font-medium text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                          />

                          <span className="text-center text-[10px] text-slate-400">
                            to
                          </span>

                          <input
                            type="time"
                            disabled={disabled}
                            value={period.closes_at}
                            onChange={(event) =>
                              updatePeriod(
                                day,
                                periodIndex,
                                "closes_at",
                                event.target.value,
                              )
                            }
                            className="h-9 min-w-0 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[12px] font-medium text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                          />

                          <button
                            type="button"
                            disabled={
                              disabled ||
                              day.periods.length === 1
                            }
                            onClick={() =>
                              removePeriod(
                                day,
                                periodIndex,
                              )
                            }
                            aria-label={`Remove ${day.day_name} period`}
                            className="grid size-8 place-items-center rounded-lg text-slate-300 transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-20"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 lg:justify-start">
                {!day.is_closed ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      addPeriod(day)
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-indigo-500 transition hover:bg-indigo-50 disabled:opacity-50"
                  >
                    <Plus size={13} />
                    Add period
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    toggleDay(day)
                  }
                  className="text-[10px] font-medium text-slate-400 transition hover:text-indigo-500 lg:hidden"
                >
                  {day.is_closed
                    ? "Mark open"
                    : "Mark closed"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer helper */}
      <div className="border-t border-[#edf0f5] bg-slate-50/50 px-5 py-2.5">
        <p className="text-[10px] leading-4 text-slate-400">
          Add more than one period when a business closes temporarily during the day and reopens later.
        </p>
      </div>
    </div>
  );
}
