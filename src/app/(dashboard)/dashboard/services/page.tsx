"use client";

import {
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  FolderPlus,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { OfferingCategoryModal } from "@/components/business-workspace/offering-category-modal";
import { OfferingFormModal } from "@/components/business-workspace/offering-form-modal";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  createOffering,
  createOfferingCategory,
  deleteOffering,
  deleteOfferingCategory,
  getOfferingCategories,
  getOfferingError,
  getOfferingFieldErrors,
  getOfferings,
  updateOffering,
  updateOfferingCategory,
  updateOfferingStatus,
} from "@/services/offering.service";
import type {
  Offering,
  OfferingCategory,
  OfferingCategoryForm,
  OfferingForm,
} from "@/types/offering";

function formatPrice(
  offering: Offering,
): string {
  const number = (
    value?: string | null,
  ) =>
    new Intl.NumberFormat(
      "en-RW",
    ).format(Number(value ?? 0));

  if (
    offering.pricing_type === "free"
  ) {
    return "Free";
  }

  if (
    offering.pricing_type === "contact"
  ) {
    return "Contact for price";
  }

  if (
    offering.pricing_type === "from"
  ) {
    return `From ${number(
      offering.price_min,
    )} ${offering.currency}`;
  }

  if (
    offering.pricing_type === "range"
  ) {
    return `${number(
      offering.price_min,
    )}–${number(
      offering.price_max,
    )} ${offering.currency}`;
  }

  return `${number(
    offering.price,
  )} ${offering.currency}`;
}

export default function ServicesPage() {
  const { selectedBusiness } =
    useBusinessWorkspace();

  const [categories, setCategories] =
    useState<OfferingCategory[]>([]);
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);

  const [offerings, setOfferings] =
    useState<Offering[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [fieldErrors, setFieldErrors] =
    useState<
      Record<string, string>
    >({});

  const [search, setSearch] =
    useState("");

  const [
    categoryFilter,
    setCategoryFilter,
  ] = useState("");

  const [
    categoryModal,
    setCategoryModal,
  ] = useState(false);

  const [
    editingCategory,
    setEditingCategory,
  ] =
    useState<OfferingCategory | null>(
      null,
    );

  const [
    offeringModal,
    setOfferingModal,
  ] = useState(false);

  const [
    editingOffering,
    setEditingOffering,
  ] =
    useState<Offering | null>(null);

  const loadData =
    useCallback(async () => {
      if (!selectedBusiness) {
        setCategories([]);
        setOfferings([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const [
          categoryResults,
          offeringResults,
        ] = await Promise.all([
          getOfferingCategories(
            selectedBusiness.public_id,
          ),
          getOfferings(
            selectedBusiness.public_id,
          ),
        ]);

        setCategories(categoryResults);
        setOfferings(offeringResults);
      } catch (requestError) {
        setError(
          getOfferingError(
            requestError,
            "Unable to load services.",
          ),
        );
      } finally {
        setLoading(false);
      }
    }, [selectedBusiness]);

  useEffect(() => {
    const initialLoad =
      window.setTimeout(() => {
        void loadData();
      }, 0);

    return () => {
      window.clearTimeout(
        initialLoad,
      );
    };
  }, [loadData]);

  const visibleOfferings =
    useMemo(() => {
      const normalized = search
        .trim()
        .toLowerCase();

      return offerings.filter(
        (offering) => {
          const matchesSearch =
            normalized === "" ||
            offering.name
              .toLowerCase()
              .includes(normalized) ||
            offering.short_description
              ?.toLowerCase()
              .includes(normalized);

          const matchesCategory =
            categoryFilter === "" ||
            offering.category
              ?.public_id ===
              categoryFilter;

          return (
            matchesSearch &&
            matchesCategory
          );
        },
      );
    }, [
      offerings,
      search,
      categoryFilter,
    ]);

  function showSuccess(
    text: string,
  ) {
    setMessage(text);
  }

  async function saveCategory(
    form: OfferingCategoryForm,
  ) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setFieldErrors({});

      const response =
        editingCategory
          ? await updateOfferingCategory(
              selectedBusiness.public_id,
              editingCategory.public_id,
              form,
            )
          : await createOfferingCategory(
              selectedBusiness.public_id,
              form,
            );

      setCategoryModal(false);
      setEditingCategory(null);

      await loadData();

      showSuccess(
        response.message ??
          "Category saved successfully.",
      );
    } catch (requestError) {
      setFieldErrors(
        getOfferingFieldErrors(
          requestError,
        ),
      );

      setError(
        getOfferingError(
          requestError,
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveService(
    form: OfferingForm,
  ) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setFieldErrors({});

      const response =
        editingOffering
          ? await updateOffering(
              selectedBusiness.public_id,
              editingOffering.public_id,
              form,
            )
          : await createOffering(
              selectedBusiness.public_id,
              form,
            );

      setOfferingModal(false);
      setEditingOffering(null);

      await loadData();

      showSuccess(
        response.message ??
          "Service saved successfully.",
      );
    } catch (requestError) {
      setFieldErrors(
        getOfferingFieldErrors(
          requestError,
        ),
      );

      setError(
        getOfferingError(
          requestError,
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function publish(
    offering: Offering,
  ) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setError("");

      const response =
        await updateOfferingStatus(
          selectedBusiness.public_id,
          offering.public_id,
          offering.status ===
            "published"
            ? "draft"
            : "published",
        );

      await loadData();

      showSuccess(
        response.message ??
          "Service status updated.",
      );
    } catch (requestError) {
      setError(
        getOfferingError(
          requestError,
        ),
      );
    }
  }

  async function removeService(
    offering: Offering,
  ) {
    if (
      !selectedBusiness ||
      !window.confirm(
        `Delete "${offering.name}"?`,
      )
    ) {
      return;
    }

    try {
      setError("");

      const response =
        await deleteOffering(
          selectedBusiness.public_id,
          offering.public_id,
        );

      await loadData();

      showSuccess(
        response.message,
      );
    } catch (requestError) {
      setError(
        getOfferingError(
          requestError,
        ),
      );
    }
  }

  async function removeCategory(
    category: OfferingCategory,
  ) {
    if (
      !selectedBusiness ||
      !window.confirm(
        `Delete category "${category.name}"? Services in it will become uncategorized.`,
      )
    ) {
      return;
    }

    try {
      setError("");

      const response =
        await deleteOfferingCategory(
          selectedBusiness.public_id,
          category.public_id,
        );

      await loadData();

      showSuccess(
        response.message,
      );
    } catch (requestError) {
      setError(
        getOfferingError(
          requestError,
        ),
      );
    }
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center text-[13px] text-slate-500">
        Create or select a business first.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Services and prices
          </p>

          <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-slate-900">
            {selectedBusiness.name} services
          </h1>

          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-slate-500">
            Manage services, categories,
            duration and pricing information.
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setFieldErrors({});
              setCategoryModal(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <FolderPlus size={14} />
            Add category
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingOffering(null);
              setFieldErrors({});
              setOfferingModal(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[11px] font-semibold text-white transition hover:bg-indigo-600"
          >
            <Plus size={14} />
            Add service
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
          {error}
        </div>
      ) : null}

      {/* MAIN WORKSPACE */}
      <div className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        {/* CATEGORIES */}
        <section className="border-b border-[#edf0f5]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2">
            <h2 className="text-[13px] font-semibold text-slate-800">
              Categories ({categories.length})
            </h2>

            <button
              type="button"
              aria-expanded={categoriesExpanded}
              aria-controls="service-categories"
              onClick={() => setCategoriesExpanded((expanded) => !expanded)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {categoriesExpanded ? "Hide categories" : "Show categories"}
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={`motion-safe:transition-transform motion-safe:duration-200 ${categoriesExpanded ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          <div
            id="service-categories"
            inert={!categoriesExpanded}
            className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200 ${categoriesExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <div className="min-h-0 overflow-hidden">
              {categories.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setFieldErrors({});
                    setCategoryModal(true);
                  }}
                  className="m-4 flex w-[calc(100%-2rem)] items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-6 text-[11px] font-semibold text-indigo-500 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <Plus size={14} />
                  Create your first category
                </button>
              ) : (
                <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {categories.map((category) => (
                    <article
                      key={category.public_id}
                      className="group flex min-w-0 flex-col rounded-xl border border-[#e2e5ed] bg-white p-3.5 transition hover:border-indigo-200"
                    >
                      {/* STATUS */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.06em] ${
                            category.is_active
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              category.is_active
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`}
                          />

                          {category.is_active
                            ? "Active"
                            : "Inactive"}
                        </span>

                        <span className="text-[9px] font-medium text-slate-400">
                          {category.offerings_count}{" "}
                          {category.offerings_count === 1
                            ? "service"
                            : "services"}
                        </span>
                      </div>

                      {/* CATEGORY INFO */}
                      <div className="mt-3 min-h-[45px]">
                        <h3
                          className="line-clamp-2 text-[12px] font-semibold leading-[17px] text-slate-900"
                          title={category.name}
                        >
                          {category.name}
                        </h3>

                        {category.description ? (
                          <p className="mt-1 line-clamp-1 text-[9px] text-slate-400">
                            {category.description}
                          </p>
                        ) : (
                          <p className="mt-1 text-[9px] text-slate-300">
                            Service category
                          </p>
                        )}
                      </div>

                      {/* ACTIONS */}
                      <div className="mt-3 flex items-center justify-end gap-1 border-t border-[#edf0f5] pt-2.5">
                        <button
                          type="button"
                          title="Edit category"
                          aria-label={`Edit ${category.name}`}
                          onClick={() => {
                            setEditingCategory(category);
                            setFieldErrors({});
                            setCategoryModal(true);
                          }}
                          className="grid size-7 place-items-center rounded-md text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-500"
                        >
                          <Pencil size={12} />
                        </button>

                        <button
                          type="button"
                          title="Delete category"
                          aria-label={`Delete ${category.name}`}
                          onClick={() =>
                            void removeCategory(category)
                          }
                          className="grid size-7 place-items-center rounded-md text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SERVICES HEADER */}
        <section>
          <div className="flex flex-col gap-3 border-b border-[#edf0f5] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-[13px] font-semibold text-slate-800">
                Services
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Manage availability,
                pricing and publication
                status.
              </p>
            </div>

            <div className="grid w-full gap-2 sm:grid-cols-[minmax(240px,420px)_180px] lg:w-auto">
              <label className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={14}
                />

                <input
                  value={search}
                  placeholder="Search services..."
                  onChange={(event) =>
                    setSearch(
                      event.target.value,
                    )
                  }
                  className="h-9 w-full rounded-lg border border-[#dfe3ec] bg-white pl-9 pr-3 text-[12px] text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                />
              </label>

              <select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(
                    event.target.value,
                  )
                }
                className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] text-slate-600 outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
              >
                <option value="">
                  All categories
                </option>

                {categories.map(
                  (category) => (
                    <option
                      key={
                        category.public_id
                      }
                      value={
                        category.public_id
                      }
                    >
                      {category.name}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid min-h-44 place-items-center">
              <div className="text-center">
                <LoaderCircle
                  className="mx-auto animate-spin text-indigo-500"
                  size={24}
                />

                <p className="mt-2 text-[11px] text-slate-400">
                  Loading services...
                </p>
              </div>
            </div>
          ) : visibleOfferings.length === 0 ? (
            <div className="py-10 text-center">
              <CircleDollarSign
                className="mx-auto text-indigo-400"
                size={28}
              />

              <h2 className="mt-3 text-[14px] font-semibold text-slate-800">
                No services found
              </h2>

              <p className="mt-1 text-[11px] text-slate-400">
                Add a service or change your filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {visibleOfferings.map((offering) => (
                <article
                  key={offering.public_id}
                  className="group relative aspect-[16/9] min-w-0 overflow-hidden rounded-xl border border-[#e2e5ed] bg-slate-900"
                >
                  {/* IMAGE BACKGROUND */}
                  {offering.image_url ? (
                    <>
                      {/* blurred fill so there is never white empty space */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={offering.image_url}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-lg"
                      />

                      {/* full image stays visible */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={offering.image_url}
                        alt={offering.name}
                        className="absolute inset-0 h-full w-full object-contain"
                      />
                    </>
                  ) : (
                    <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-indigo-100 to-slate-200 text-indigo-400">
                      <CircleDollarSign size={34} />
                    </div>
                  )}

                  {/* IMAGE SHADE */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/20 to-slate-950/5" />

                  {/* TOP ACTIONS */}
                  <div className="absolute left-2 top-2 flex items-center gap-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                    <button
                      type="button"
                      title="Edit service"
                      aria-label={`Edit ${offering.name}`}
                      onClick={() => {
                        setEditingOffering(offering);
                        setFieldErrors({});
                        setOfferingModal(true);
                      }}
                      className="grid size-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-indigo-600"
                    >
                      <Pencil size={13} />
                    </button>

                    <button
                      type="button"
                      title={
                        offering.status === "published"
                          ? "Unpublish"
                          : "Publish"
                      }
                      aria-label={
                        offering.status === "published"
                          ? `Unpublish ${offering.name}`
                          : `Publish ${offering.name}`
                      }
                      onClick={() =>
                        void publish(offering)
                      }
                      className="grid size-8 place-items-center rounded-lg bg-white/90 text-indigo-600 shadow-sm backdrop-blur transition hover:bg-white"
                    >
                      <Send size={13} />
                    </button>

                    <button
                      type="button"
                      title="Delete service"
                      aria-label={`Delete ${offering.name}`}
                      onClick={() =>
                        void removeService(offering)
                      }
                      className="grid size-8 place-items-center rounded-lg bg-white/90 text-red-500 shadow-sm backdrop-blur transition hover:bg-red-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {/* STATUS */}
                  <span
                    className={`absolute right-2 top-2 rounded-md px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.06em] shadow-sm backdrop-blur ${
                      offering.status === "published"
                        ? "bg-emerald-50/95 text-emerald-600"
                        : "bg-amber-50/95 text-amber-600"
                    }`}
                  >
                    {offering.status}
                  </span>

                  {/* SERVICE INFO OVER IMAGE */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <h3
                      className="line-clamp-2 text-[14px] font-semibold leading-[18px] text-white"
                      title={offering.name}
                    >
                      {offering.name}
                    </h3>

                    <p className="mt-1 truncate text-[10px] text-white/65">
                      {offering.category?.name ??
                        "Uncategorized"}
                    </p>

                    <div className="mt-2 flex items-end justify-between gap-3">
                      <p className="min-w-0 truncate text-[12px] font-semibold text-white">
                        {formatPrice(offering)}
                      </p>

                      {offering.duration_minutes ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[9px] font-medium text-white/85 backdrop-blur">
                          <Clock3 size={10} />
                          {offering.duration_minutes}m
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* CATEGORY MODAL */}
      {categoryModal ? (
        <OfferingCategoryModal
          key={
            editingCategory
              ?.public_id ??
            "new-category"
          }
          category={
            editingCategory
          }
          saving={saving}
          errors={fieldErrors}
          onClose={() => {
            setCategoryModal(false);
            setEditingCategory(null);
          }}
          onSave={saveCategory}
        />
      ) : null}

      {/* SERVICE MODAL */}
      {offeringModal ? (
        <OfferingFormModal
          businessId={selectedBusiness.public_id}
          key={
            editingOffering
              ?.public_id ??
            "new-offering"
          }
          offering={
            editingOffering
          }
          categories={categories}
          currency={
            selectedBusiness.currency
          }
          saving={saving}
          errors={fieldErrors}
          onClose={() => {
            setOfferingModal(false);
            setEditingOffering(null);
          }}
          onSave={saveService}
        />
      ) : null}

      {/* SUCCESS MODAL */}
      {message ? (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/30 px-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-success-title"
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
              aria-label="Close"
              onClick={() =>
                setMessage("")
              }
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>

            <div className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2
                size={22}
              />
            </div>

            <h2
              id="service-success-title"
              className="mt-4 text-[18px] font-semibold text-slate-900"
            >
              Changes saved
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
