"use client";

import {
  LoaderCircle,
  Save,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useState,
} from "react";

import type {
  OfferingCategory,
  OfferingCategoryForm,
} from "@/types/offering";

interface Props {
  category: OfferingCategory | null;
  saving: boolean;
  errors: Record<string, string>;
  onClose: () => void;
  onSave: (
    form: OfferingCategoryForm,
  ) => Promise<void>;
}

const inputClass =
  "mt-1.5 h-9 w-full rounded-lg border border-[#dfe3ec] " +
  "bg-white px-3 text-[12px] text-slate-700 outline-none transition " +
  "placeholder:text-slate-300 focus:border-indigo-300 " +
  "focus:ring-2 focus:ring-indigo-50";

export function OfferingCategoryModal({
  category,
  saving,
  errors,
  onClose,
  onSave,
}: Props) {
  const [form, setForm] =
    useState<OfferingCategoryForm>({
      name:
        category?.name ?? "",
      description:
        category?.description ?? "",
      sort_order: String(
        category?.sort_order ?? 0,
      ),
      is_active:
        category?.is_active ?? true,
    });

  function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    void onSave(form);
  }

  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
      <form
        onSubmit={submit}
        className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15"
      >
        <header className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
              Service category
            </p>

            <h2 className="mt-1 text-[18px] font-semibold text-slate-900">
              {category
                ? "Edit category"
                : "Create category"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        </header>

        <div className="p-4">
          <section className="rounded-xl border border-[#e5e8ef] p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <label>
                <span className="text-[11px] font-semibold text-slate-600">
                  Category name
                </span>

                <input
                  required
                  value={form.name}
                  placeholder="Hair services"
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        name:
                          event.target
                            .value,
                      }),
                    )
                  }
                  className={inputClass}
                />

                {errors.name ? (
                  <span className="mt-1 block text-[10px] text-red-500">
                    {errors.name}
                  </span>
                ) : null}
              </label>

              <label>
                <span className="text-[11px] font-semibold text-slate-600">
                  Sort order
                </span>

                <input
                  type="number"
                  min="0"
                  value={
                    form.sort_order
                  }
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        sort_order:
                          event.target
                            .value,
                      }),
                    )
                  }
                  className={inputClass}
                />
              </label>

              <label className="sm:col-span-2">
                <span className="text-[11px] font-semibold text-slate-600">
                  Description
                </span>

                <textarea
                  rows={3}
                  value={
                    form.description
                  }
                  placeholder="Describe this group of services."
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        description:
                          event.target
                            .value,
                      }),
                    )
                  }
                  className="mt-1.5 min-h-[78px] w-full resize-none rounded-lg border border-[#dfe3ec] px-3 py-2 text-[12px] leading-5 text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 sm:col-span-2">
                <div>
                  <p className="text-[11px] font-semibold text-slate-700">
                    Active category
                  </p>

                  <p className="text-[9px] text-slate-400">
                    Available for assigning services.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={
                    form.is_active
                  }
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        is_active:
                          event.target
                            .checked,
                      }),
                    )
                  }
                  className="size-4 accent-indigo-500"
                />
              </label>
            </div>
          </section>
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#edf0f5] bg-slate-50/60 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[11px] font-semibold text-slate-600"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle
                className="animate-spin"
                size={13}
              />
            ) : (
              <Save size={13} />
            )}

            {saving
              ? "Saving..."
              : "Save category"}
          </button>
        </footer>
      </form>
    </div>
  );
}
