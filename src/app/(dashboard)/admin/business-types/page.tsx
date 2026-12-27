"use client";

import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  createAdminBusinessType,
  deleteAdminBusinessType,
  getAdminBusinessTypes,
  getBusinessTypeError,
  updateAdminBusinessType,
  updateAdminBusinessTypeStatus,
} from "@/services/admin-business-type.service";
import type {
  AdminBusinessType,
  BusinessTypeStatusFilter,
} from "@/types/admin-business-type";

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface FormState {
  name: string;
  slug: string;
  schema_type: string;
  icon: string;
  description: string;
  is_active: boolean;
  sort_order: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  schema_type: "LocalBusiness",
  icon: "",
  description: "",
  is_active: true,
  sort_order: "0",
};

const statusOptions: Array<{
  label: string;
  value: BusinessTypeStatusFilter;
}> = [
  {
    label: "All",
    value: "all",
  },
  {
    label: "Active",
    value: "active",
  },
  {
    label: "Inactive",
    value: "inactive",
  },
];

function businessCount(
  item: AdminBusinessType,
): number {
  return Number(
    (
      item as AdminBusinessType & {
        businesses_count?: number;
      }
    ).businesses_count ?? 0,
  );
}

function BusinessTypeIcon() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
      <Tags
        size={16}
        strokeWidth={1.8}
      />
    </span>
  );
}

function StatusBadge({
  active,
}: {
  active: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-600"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-slate-400"
        }`}
      />

      {active
        ? "Active"
        : "Inactive"}
    </span>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold text-slate-700">
        {label}
      </span>

      <div className="mt-1.5">
        {children}
      </div>
    </label>
  );
}

function BusinessTypeModal({
  item,
  saving,
  onClose,
  onSaved,
}: {
  item: AdminBusinessType | null;
  saving: boolean;
  onClose: () => void;
  onSaved: (
    message: string,
  ) => void;
}) {
  const [form, setForm] =
    useState<FormState>(() => {
      if (!item) {
        return EMPTY_FORM;
      }

      return {
        name: item.name,
        slug: item.slug,
        schema_type:
          item.schema_type,
        icon:
          item.icon ?? "",
        description:
          item.description ?? "",
        is_active:
          item.is_active,
        sort_order: String(
          item.sort_order,
        ),
      };
    });

  const [error, setError] =
    useState("");

  function update(
    field: keyof FormState,
    value: string | boolean,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug
          .trim()
          .toLowerCase(),
        schema_type:
          form.schema_type.trim(),
        icon:
          form.icon.trim(),
        description:
          form.description.trim(),
        is_active:
          form.is_active,
        sort_order:
          Number(
            form.sort_order,
          ) || 0,
      };

      const response = item
        ? await updateAdminBusinessType(
            item.id,
            payload,
          )
        : await createAdminBusinessType(
            payload,
          );

      onSaved(
        response.message ||
          (item
            ? "Business type updated successfully."
            : "Business type created successfully."),
      );
    } catch (
      requestError
    ) {
      setError(
        getBusinessTypeError(
          requestError,
          "Unable to save the business type.",
        ),
      );
    }
  }

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
      <form
        onSubmit={submit}
        className="w-full max-w-[620px] overflow-hidden rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-[#e5e8ef] px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-500">
              Platform configuration
            </p>

            <h2 className="mt-1 text-[18px] font-semibold text-slate-900">
              {item
                ? "Edit business type"
                : "Add business type"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          {error ? (
            <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[11px] text-red-700">
              {error}
            </div>
          ) : null}

          <Field label="Business type name">
            <input
              required
              value={form.name}
              onChange={(event) =>
                update(
                  "name",
                  event.target.value,
                )
              }
              placeholder="Restaurant"
              className="h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </Field>

          <Field label="Slug">
            <input
              required
              value={form.slug}
              onChange={(event) =>
                update(
                  "slug",
                  event.target.value,
                )
              }
              placeholder="restaurant"
              className="h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </Field>

          <Field label="Schema.org type">
            <input
              required
              value={
                form.schema_type
              }
              onChange={(event) =>
                update(
                  "schema_type",
                  event.target.value,
                )
              }
              placeholder="Restaurant"
              className="h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </Field>

          <Field label="Display order">
            <input
              type="number"
              min="0"
              value={
                form.sort_order
              }
              onChange={(event) =>
                update(
                  "sort_order",
                  event.target.value,
                )
              }
              className="h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </Field>

          <Field label="Icon">
            <input
              value={form.icon}
              onChange={(event) =>
                update(
                  "icon",
                  event.target.value,
                )
              }
              placeholder="Optional icon name"
              className="h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[12px] outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </Field>

          <Field label="Status">
            <button
              type="button"
              onClick={() =>
                update(
                  "is_active",
                  !form.is_active,
                )
              }
              className={`flex h-10 w-full items-center justify-between rounded-lg border px-3 text-[12px] font-medium ${
                form.is_active
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-[#dfe3ec] bg-slate-50 text-slate-500"
              }`}
            >
              <span>
                {form.is_active
                  ? "Active"
                  : "Inactive"}
              </span>

              <span
                className={`relative h-5 w-9 rounded-full ${
                  form.is_active
                    ? "bg-emerald-500"
                    : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 size-4 rounded-full bg-white transition ${
                    form.is_active
                      ? "left-[18px]"
                      : "left-0.5"
                  }`}
                />
              </span>
            </button>
          </Field>

          <label className="block sm:col-span-2">
            <span className="text-[11px] font-semibold text-slate-700">
              Description
            </span>

            <textarea
              rows={3}
              value={
                form.description
              }
              onChange={(event) =>
                update(
                  "description",
                  event.target.value,
                )
              }
              placeholder="Short description of this business category."
              className="mt-1.5 w-full resize-none rounded-lg border border-[#dfe3ec] px-3 py-2.5 text-[12px] leading-5 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
          >
            {saving ? (
              <Loader2
                size={13}
                className="animate-spin"
              />
            ) : null}

            {item
              ? "Save changes"
              : "Add business type"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AdminBusinessTypesPage() {
  const [
    items,
    setItems,
  ] =
    useState<
      AdminBusinessType[]
    >([]);

  const [
    pagination,
    setPagination,
  ] =
    useState<Pagination>({
      current_page: 1,
      last_page: 1,
      per_page: 15,
      total: 0,
    });

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    status,
    setStatus,
  ] =
    useState<BusinessTypeStatusFilter>(
      "all",
    );

  const [page, setPage] =
    useState(1);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  const [
    modalOpen,
    setModalOpen,
  ] = useState(false);

  const [
    editing,
    setEditing,
  ] =
    useState<AdminBusinessType | null>(
      null,
    );

  const [
    confirmDelete,
    setConfirmDelete,
  ] =
    useState<AdminBusinessType | null>(
      null,
    );

  const [
    actionId,
    setActionId,
  ] =
    useState<number | null>(
      null,
    );

  const loadTypes =
    useCallback(
      async (
        refresh = false,
      ) => {
        try {
          if (refresh) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const result =
            await getAdminBusinessTypes(
              {
                search:
                  search.trim() ||
                  undefined,
                status,
                page,
                per_page: 15,
              },
            );

          const normalized =
            result as unknown as {
              business_types?: AdminBusinessType[];
              types?: AdminBusinessType[];
              pagination: Pagination;
            };

          setItems(
            normalized.business_types ??
              normalized.types ??
              [],
          );

          setPagination(
            normalized.pagination,
          );
        } catch (
          requestError
        ) {
          setError(
            getBusinessTypeError(
              requestError,
              "Unable to load business types.",
            ),
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [
        page,
        search,
        status,
      ],
    );

  useEffect(() => {
    const timer =
      window.setTimeout(
        () => {
          void loadTypes();
        },
        0,
      );

    return () =>
      window.clearTimeout(
        timer,
      );
  }, [loadTypes]);

  function applySearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (page === 1) {
      void loadTypes();
    } else {
      setPage(1);
    }
  }

  function changeStatus(
    value: BusinessTypeStatusFilter,
  ) {
    setStatus(value);
    setPage(1);
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(
    item: AdminBusinessType,
  ) {
    setEditing(item);
    setModalOpen(true);
  }

  async function saved(
    message: string,
  ) {
    setSaving(true);

    try {
      setModalOpen(false);
      setEditing(null);
      setSuccess(message);
      await loadTypes(true);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(
    item: AdminBusinessType,
  ) {
    try {
      setActionId(item.id);
      setError("");
      setSuccess("");

      const response =
        await updateAdminBusinessTypeStatus(
          item,
        );

      setSuccess(
        response.message ||
          "Business type status updated.",
      );

      await loadTypes(true);
    } catch (
      requestError
    ) {
      setError(
        getBusinessTypeError(
          requestError,
          "Unable to update status.",
        ),
      );
    } finally {
      setActionId(null);
    }
  }

  async function removeType() {
    if (!confirmDelete) {
      return;
    }

    try {
      setActionId(
        confirmDelete.id,
      );

      setError("");
      setSuccess("");

      const response =
        await deleteAdminBusinessType(
          confirmDelete.id,
        );

      setSuccess(
        response.message ||
          "Business type deleted.",
      );

      setConfirmDelete(null);

      await loadTypes(true);
    } catch (
      requestError
    ) {
      setError(
        getBusinessTypeError(
          requestError,
          "Unable to delete business type.",
        ),
      );

      setConfirmDelete(null);
    } finally {
      setActionId(null);
    }
  }

  const activeVisible =
    items.filter(
      (item) =>
        item.is_active,
    ).length;

  const inactiveVisible =
    items.length -
    activeVisible;

  return (
    <main className="px-6 py-7 sm:px-8">
      <div className="mx-auto w-full max-w-[1500px]">
        {/* HEADER */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
              Platform configuration
            </p>

            <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
              Business types
            </h1>

            <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-slate-500">
              Manage the business categories available during registration and their Schema.org mapping.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={refreshing}
              onClick={() =>
                void loadTypes(
                  true,
                )
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
            >
              <RefreshCw
                size={14}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white hover:bg-indigo-600"
            >
              <Plus size={14} />
              Add business type
            </button>
          </div>
        </div>

        {error ? (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
            {error}
          </div>
        ) : null}

        {success ? (
          <div className="fixed right-5 top-24 z-[120] flex max-w-sm items-start gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 shadow-lg">
            <p className="flex-1 text-[12px] text-slate-700">
              {success}
            </p>

            <button
              type="button"
              onClick={() =>
                setSuccess("")
              }
              className="text-slate-400 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        {/* SUMMARY */}
        <section className="mt-6 grid grid-cols-3 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-slate-400">
              Total types
            </p>

            <p className="mt-1 text-[20px] font-semibold text-slate-900">
              {pagination.total.toLocaleString()}
            </p>
          </div>

          <div className="border-l border-[#edf0f5] px-5 py-3.5">
            <p className="text-[11px] text-slate-400">
              Active on this page
            </p>

            <p className="mt-1 text-[20px] font-semibold text-emerald-600">
              {activeVisible}
            </p>
          </div>

          <div className="border-l border-[#edf0f5] px-5 py-3.5">
            <p className="text-[11px] text-slate-400">
              Inactive on this page
            </p>

            <p className="mt-1 text-[20px] font-semibold text-slate-600">
              {inactiveVisible}
            </p>
          </div>
        </section>

        {/* SEARCH */}
        <section className="mt-4 rounded-xl border border-[#e2e5ed] bg-white p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={
                applySearch
              }
              className="relative w-full max-w-[620px]"
            >
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value,
                  )
                }
                placeholder="Search name, slug or Schema.org type"
                className="h-10 w-full rounded-lg border border-[#dfe3ec] bg-white pl-10 pr-4 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
              />
            </form>

            <div className="flex gap-1.5">
              {statusOptions.map(
                (option) => (
                  <button
                    key={
                      option.value
                    }
                    type="button"
                    onClick={() =>
                      changeStatus(
                        option.value,
                      )
                    }
                    className={`h-9 rounded-lg px-3 text-[11px] font-semibold transition ${
                      status ===
                      option.value
                        ? "bg-indigo-500 text-white"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    {
                      option.label
                    }
                  </button>
                ),
              )}
            </div>
          </div>
        </section>

        {/* TABLE */}
        <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">
                Business types
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Platform business classification and structured-data mapping
              </p>
            </div>

            <div className="text-right">
              <p className="text-[12px] font-medium text-slate-600">
                {pagination.total} types
              </p>

              <p className="mt-0.5 text-[10px] text-slate-400">
                Page {pagination.current_page} of {pagination.last_page}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid min-h-[300px] place-items-center">
              <Loader2
                size={23}
                className="animate-spin text-indigo-500"
              />
            </div>
          ) : items.length ===
            0 ? (
            <div className="px-6 py-12 text-center">
              <Tags
                size={24}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 text-[14px] font-semibold text-slate-800">
                No business types found
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-slate-50/70">
                  <tr>
                    {[
                      "Business type",
                      "Schema type",
                      "Businesses",
                      "Order",
                      "Status",
                      "Actions",
                    ].map(
                      (
                        heading,
                      ) => (
                        <th
                          key={
                            heading
                          }
                          className={`px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 ${
                            heading ===
                            "Actions"
                              ? "text-right"
                              : ""
                          }`}
                        >
                          {
                            heading
                          }
                        </th>
                      ),
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#edf0f5]">
                  {items.map(
                    (item) => (
                      <tr
                        key={
                          item.id
                        }
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <BusinessTypeIcon />

                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-slate-900">
                                {
                                  item.name
                                }
                              </p>

                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {
                                  item.slug
                                }
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-[12px] font-medium text-slate-600">
                          {
                            item.schema_type
                          }
                        </td>

                        <td className="px-4 py-3 text-[12px] font-medium text-slate-700">
                          {businessCount(
                            item,
                          )}
                        </td>

                        <td className="px-4 py-3 text-[12px] text-slate-600">
                          {
                            item.sort_order
                          }
                        </td>

                        <td className="px-4 py-3">
                          <StatusBadge
                            active={
                              item.is_active
                            }
                          />
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openEdit(
                                  item,
                                )
                              }
                              className="grid size-8 place-items-center rounded-md text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                              title="Edit business type"
                            >
                              <Edit3
                                size={
                                  14
                                }
                              />
                            </button>

                            <button
                              type="button"
                              disabled={
                                actionId ===
                                item.id
                              }
                              onClick={() =>
                                void toggleStatus(
                                  item,
                                )
                              }
                              className={`grid size-8 place-items-center rounded-md transition ${
                                item.is_active
                                  ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                              title={
                                item.is_active
                                  ? "Deactivate"
                                  : "Activate"
                              }
                            >
                              {actionId ===
                              item.id ? (
                                <Loader2
                                  size={
                                    14
                                  }
                                  className="animate-spin"
                                />
                              ) : (
                                <Power
                                  size={
                                    14
                                  }
                                />
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={
                                businessCount(
                                  item,
                                ) > 0
                              }
                              onClick={() =>
                                setConfirmDelete(
                                  item,
                                )
                              }
                              className="grid size-8 place-items-center rounded-md text-slate-300 transition enabled:hover:bg-red-50 enabled:hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                              title={
                                businessCount(
                                  item,
                                ) > 0
                                  ? "This type is used by businesses"
                                  : "Delete business type"
                              }
                            >
                              <Trash2
                                size={
                                  14
                                }
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {pagination.last_page >
        1 ? (
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={
                pagination.current_page <=
                1
              }
              onClick={() =>
                setPage(
                  pagination.current_page -
                    1,
                )
              }
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:opacity-40"
            >
              <ChevronLeft
                size={13}
              />
              Previous
            </button>

            <span className="rounded-lg bg-indigo-500 px-3 py-2 text-[11px] font-semibold text-white">
              {
                pagination.current_page
              }
            </span>

            <button
              type="button"
              disabled={
                pagination.current_page >=
                pagination.last_page
              }
              onClick={() =>
                setPage(
                  pagination.current_page +
                    1,
                )
              }
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:opacity-40"
            >
              Next
              <ChevronRight
                size={13}
              />
            </button>
          </div>
        ) : null}
      </div>

      {modalOpen ? (
        <BusinessTypeModal
          item={editing}
          saving={saving}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSaved={(message) =>
            void saved(
              message,
            )
          }
        />
      ) : null}

      {confirmDelete ? (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[400px] overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="px-5 py-5">
              <span className="grid size-9 place-items-center rounded-lg bg-red-50 text-red-600">
                <Trash2
                  size={16}
                />
              </span>

              <h2 className="mt-4 text-[17px] font-semibold text-slate-900">
                Delete business type?
              </h2>

              <p className="mt-2 text-[12px] leading-5 text-slate-500">
                Delete{" "}
                <strong>
                  {
                    confirmDelete.name
                  }
                </strong>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
              <button
                type="button"
                onClick={() =>
                  setConfirmDelete(
                    null,
                  )
                }
                className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  void removeType()
                }
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-red-600 px-4 text-[12px] font-semibold text-white hover:bg-red-700"
              >
                <Trash2
                  size={13}
                />
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
