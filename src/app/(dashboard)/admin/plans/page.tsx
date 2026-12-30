"use client";

import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Crown,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";

import {
  createAdminPlan,
  deleteAdminPlan,
  getAdminPlanError,
  getAdminPlans,
  updateAdminPlan,
  updateAdminPlanStatus,
} from "@/services/admin-plan.service";
import type {
  AdminPlan,
  AdminPlanForm,
  PlanFeature,
  PlanFeatureOption,
  PlanLimitKey,
  PlanPagination,
  PlanStatusFilter,
} from "@/types/admin-plan";

const limitFields: Array<{ value: PlanLimitKey; label: string }> = [
  { value: "businesses", label: "Businesses" },
  { value: "locations", label: "Locations" },
  { value: "offerings", label: "Offerings" },
  { value: "media_assets", label: "Media assets" },
  { value: "knowledge_entries", label: "Knowledge entries" },
  { value: "team_members", label: "Team members" },
];

const emptyForm: AdminPlanForm = {
  name: "",
  slug: "",
  description: "",
  monthly_price: "0",
  yearly_price: "0",
  currency: "RWF",
  trial_days: 0,
  limits: {
    businesses: 1,
    locations: 1,
    offerings: 10,
    media_assets: 10,
    knowledge_entries: 10,
    team_members: 1,
  },
  features: ["profile"],
  highlights: [],
  is_active: true,
  is_featured: false,
  sort_order: 0,
};

const emptyPagination: PlanPagination = {
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
};

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatMoney(value: string, currency: string): string {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return `${currency} 0`;
  }

  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [features, setFeatures] = useState<PlanFeatureOption[]>([]);
  const [pagination, setPagination] = useState<PlanPagination>(emptyPagination);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<PlanStatusFilter>("all");

  const [form, setForm] = useState<AdminPlanForm>(emptyForm);
  const [editing, setEditing] = useState<AdminPlan | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
    }, 400);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadPlans = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminPlans({
          search,
          status,
          page,
          per_page: 15,
        });

        setPlans(data.plans);
        setFeatures(data.available_features);
        setPagination(data.pagination);
      } catch (requestError) {
        setError(getAdminPlanError(requestError, "Unable to load plans."));
      } finally {
        setLoading(false);
      }
    },
    [search, status],
  );

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadPlans(1);
    }, 0);

    return () => {
      window.clearTimeout(initialLoad);
    };
  }, [loadPlans]);

  function openCreateModal() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(plan: AdminPlan) {
    setEditing(plan);
    setFormError("");
    setForm({
      name: plan.name,
      slug: plan.slug,
      description: plan.description ?? "",
      monthly_price: String(Number(plan.monthly_price)),
      yearly_price: String(Number(plan.yearly_price)),
      currency: plan.currency,
      trial_days: plan.trial_days,
      limits: {
        businesses: plan.limits.businesses ?? null,
        locations: plan.limits.locations ?? null,
        offerings: plan.limits.offerings ?? null,
        media_assets: plan.limits.media_assets ?? null,
        knowledge_entries: plan.limits.knowledge_entries ?? null,
        team_members: plan.limits.team_members ?? null,
      },
      features: plan.features,
      highlights: plan.highlights,
      is_active: plan.is_active,
      is_featured: plan.is_featured,
      sort_order: plan.sort_order,
    });
    setModalOpen(true);
  }

  function toggleFeature(feature: PlanFeature) {
    setForm((current) => ({
      ...current,
      features: current.features.includes(feature)
        ? current.features.filter((item) => item !== feature)
        : [...current.features, feature],
    }));
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setFormError("");
    setMessage("");

    const payload = {
      ...form,
      highlights: form.highlights.map((line) => line.trim()).filter(Boolean),
    };

    try {
      const response = editing
        ? await updateAdminPlan(editing.id, payload)
        : await createAdminPlan(payload);

      setMessage(
        response.message ??
          (editing
            ? "Plan updated successfully."
            : "Plan created successfully."),
      );

      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);

      await loadPlans(editing ? pagination.current_page : 1);
    } catch (requestError) {
      setFormError(
        getAdminPlanError(
          requestError,
          editing ? "Unable to update plan." : "Unable to create plan.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(plan: AdminPlan) {
    if (
      !window.confirm(
        `${plan.is_active ? "Deactivate" : "Activate"} ${plan.name}?`,
      )
    ) {
      return;
    }

    setActionId(plan.id);
    setError("");
    setMessage("");

    try {
      const response = await updateAdminPlanStatus(plan);
      setMessage(response.message ?? "Plan status updated.");
      await loadPlans(pagination.current_page);
    } catch (requestError) {
      setError(getAdminPlanError(requestError));
    } finally {
      setActionId(null);
    }
  }

  async function removePlan(plan: AdminPlan) {
    const customers = plan.subscriptions_count ?? 0;

    if (
      !window.confirm(
        customers > 0
          ? `Delete ${plan.name}? ${customers} existing subscription(s) keep this plan, price and invoices. New customers can no longer choose it.`
          : `Delete ${plan.name}?`,
      )
    ) {
      return;
    }

    setActionId(plan.id);
    setError("");
    setMessage("");

    try {
      const response = await deleteAdminPlan(plan.id);
      setMessage(response.message);
      await loadPlans(pagination.current_page);
    } catch (requestError) {
      setError(getAdminPlanError(requestError));
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-7 sm:px-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Revenue management
          </p>

          <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
            Subscription plans
          </h1>

          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-slate-500">
            Configure pricing, limits and visibility features for every Vizo
            subscription level.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
        >
          <Plus size={14} />
          Create plan
        </button>
      </section>


      {message ? (
        <div className="mt-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
          <span className="flex items-center gap-2 text-[12px] font-medium text-emerald-700">
            <CheckCircle2 size={15} />
            {message}
          </span>

          <button
            type="button"
            onClick={() => setMessage("")}
            className="text-emerald-500 hover:text-emerald-700"
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="mt-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <span className="flex items-center gap-2 text-[12px] font-medium text-red-700">
            <CircleAlert size={15} />
            {error}
          </span>

          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-400 hover:text-red-700"
          >
            <X size={14} />
          </button>
        </div>
      ) : null}


      <section className="mt-6 rounded-xl border border-[#e2e5ed] bg-white p-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-[620px]">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search plan name or slug"
              className="h-10 w-full rounded-lg border border-[#dfe3ec] bg-white pl-10 pr-4 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
          </div>

          <div className="flex gap-1.5">
            {(["all", "active", "inactive"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatus(filter)}
                className={`h-9 rounded-lg px-3 text-[11px] font-semibold capitalize transition ${
                  status === filter
                    ? "bg-indigo-500 text-white"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </section>


      {loading ? (
        <div className="grid min-h-[260px] place-items-center">
          <div className="text-center">
            <Loader2
              size={23}
              className="mx-auto animate-spin text-indigo-500"
            />

            <p className="mt-3 text-[12px] text-slate-500">
              Loading subscription plans...
            </p>
          </div>
        </div>
      ) : plans.length === 0 ? (
        <div className="mt-4 rounded-xl border border-[#e2e5ed] bg-white px-6 py-12 text-center">
          <WalletCards
            size={24}
            className="mx-auto text-slate-300"
          />

          <h2 className="mt-3 text-[14px] font-semibold text-slate-800">
            No plans found
          </h2>

          <p className="mt-1 text-[12px] text-slate-400">
            No subscription plans match the current filters.
          </p>
        </div>
      ) : (
        <section className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`relative overflow-hidden rounded-xl border bg-white p-4  ${
                plan.is_featured
                  ? "border-indigo-300 bg-indigo-50/20"
                  : "border-slate-200"
              }`}
            >
              {plan.is_featured ? (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600">
                  <Crown className="size-4" />
                  Featured
                </span>
              ) : null}

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-slate-950">
                    {plan.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">{plan.slug}</p>
                </div>

                <span
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    plan.is_active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {plan.is_active ? "Active" : "Inactive"}
                </span>
              </div>

              <p className="mt-5 min-h-10 text-sm leading-6 text-slate-600">
                {plan.description || "No plan description."}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#f8f9fc] p-4">
                  <p className="text-[10px] font-medium uppercase text-slate-400">
                    Monthly
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {formatMoney(plan.monthly_price, plan.currency)}
                  </p>
                </div>

                <div className="rounded-lg bg-[#f8f9fc] p-4">
                  <p className="text-[10px] font-medium uppercase text-slate-400">
                    Yearly
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {formatMoney(plan.yearly_price, plan.currency)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {plan.features.slice(0, 5).map((feature) => (
                  <span
                    key={feature}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-3 py-1 text-[10px] font-medium text-blue-700"
                  >
                    <Check className="size-3" />
                    {features.find((item) => item.value === feature)?.label ??
                      feature.replaceAll("_", " ")}
                  </span>
                ))}

                {plan.features.length > 5 ? (
                  <span className="rounded-md bg-slate-100 px-3 py-1 text-[10px] font-medium text-slate-600">
                    +{plan.features.length - 5} more
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <p className="text-sm font-semibold text-slate-500">
                  {plan.subscriptions_count ?? 0} subscriptions
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(plan)}
                    className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700"
                  >
                    <Pencil className="size-4" />
                  </button>

                  <button
                    type="button"
                    disabled={actionId === plan.id || plan.slug === "free"}
                    onClick={() => void toggleStatus(plan)}
                    className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700 disabled:opacity-30"
                  >
                    <Power className="size-4" />
                  </button>

                  <button
                    type="button"
                    disabled={
                      actionId === plan.id || plan.slug === "free"
                    }
                    onClick={() => void removePlan(plan)}
                    aria-label={`Delete ${plan.name}`}
                    title={
                      plan.slug === "free"
                        ? "The Free plan is needed for businesses without a paid plan. You can edit it."
                        : "Delete plan"
                    }
                    className="grid size-10 place-items-center rounded-xl bg-rose-50 text-rose-700 disabled:opacity-30"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && pagination.total > 0 ? (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-500">
            Page {pagination.current_page} of {pagination.last_page}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.current_page <= 1}
              onClick={() => void loadPlans(pagination.current_page - 1)}
              className="grid size-10 place-items-center rounded-xl border border-slate-200 disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>

            <button
              type="button"
              disabled={pagination.current_page >= pagination.last_page}
              onClick={() => void loadPlans(pagination.current_page + 1)}
              className="grid size-10 place-items-center rounded-xl border border-slate-200 disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

      {modalOpen ? (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="flex min-h-full items-center justify-center">
            <form
              onSubmit={submitForm}
              className="my-6 w-full max-w-4xl overflow-hidden rounded-xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
                <div>
                  <h2 className="text-[16px] font-semibold">
                    {editing ? "Edit plan" : "Create plan"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Configure pricing, limits and available features.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="grid size-10 place-items-center rounded-xl bg-slate-100"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="grid gap-5 p-6 sm:grid-cols-2">
                <FormInput
                  label="Plan name"
                  value={form.name}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      name: value,
                      slug: editing ? current.slug : makeSlug(value),
                    }))
                  }
                />

                <FormInput
                  label="Slug (used in links)"
                  disabled={editing?.slug === "free"}
                  value={form.slug}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      slug: makeSlug(value),
                    }))
                  }
                />

                <FormInput
                  label="Monthly price (RWF)"
                  disabled={editing?.slug === "free"}
                  type="number"
                  value={form.monthly_price}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      monthly_price: value,
                    }))
                  }
                />

                <FormInput
                  label="Yearly price (RWF)"
                  disabled={editing?.slug === "free"}
                  type="number"
                  value={form.yearly_price}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      yearly_price: value,
                    }))
                  }
                />

                <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
                  Prices are in RWF because Mobile Money collects RWF. A new
                  price is for new subscriptions and plan changes. Customers who
                  already have this plan keep the price they agreed to.
                </p>

                <FormInput
                  label="Trial days"
                  type="number"
                  value={String(form.trial_days)}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      trial_days: Number(value),
                    }))
                  }
                />

                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-bold text-slate-700">
                    Description
                  </span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </label>

                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-bold text-slate-700">
                    Points shown to customers (one per line)
                  </span>
                  <textarea
                    rows={5}
                    value={form.highlights.join("\n")}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        highlights: event.target.value.split("\n"),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                  <span className="block text-xs text-slate-500">
                    Leave empty to list the limits and features below
                    automatically.
                  </span>
                </label>

                <div className="sm:col-span-2">
                  <h3 className="font-black text-slate-900">Usage limits</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Leave a limit empty for unlimited access.
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {limitFields.map((limit) => (
                      <FormInput
                        key={limit.value}
                        label={limit.label}
                        type="number"
                        required={false}
                        value={
                          form.limits[limit.value] === null
                            ? ""
                            : String(form.limits[limit.value])
                        }
                        onChange={(value) =>
                          setForm((current) => ({
                            ...current,
                            limits: {
                              ...current.limits,
                              [limit.value]:
                                value === "" ? null : Number(value),
                            },
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <h3 className="font-black text-slate-900">Plan features</h3>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map((feature) => {
                      const selected = form.features.includes(feature.value);

                      return (
                        <button
                          key={feature.value}
                          type="button"
                          onClick={() => toggleFeature(feature.value)}
                          className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-bold ${
                            selected
                              ? "border-blue-300 bg-blue-50 text-blue-700"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          <span
                            className={`grid size-5 place-items-center rounded ${
                              selected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100"
                            }`}
                          >
                            {selected ? <Check className="size-3" /> : null}
                          </span>
                          {feature.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <FormInput
                  label="Sort order"
                  type="number"
                  value={String(form.sort_order)}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      sort_order: Number(value),
                    }))
                  }
                />

                <div className="flex flex-col justify-end gap-3">
                  <Checkbox
                    label="Active plan (customers can choose it)"
                    checked={form.is_active}
                    onChange={(checked) =>
                      setForm((current) => ({
                        ...current,
                        is_active: checked,
                      }))
                    }
                  />

                  <Checkbox
                    label="Featured plan"
                    checked={form.is_featured}
                    onChange={(checked) =>
                      setForm((current) => ({
                        ...current,
                        is_featured: checked,
                      }))
                    }
                  />
                </div>
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="mx-6 mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  <CircleAlert size={15} className="shrink-0" />
                  {formError}
                </p>
              ) : null}

              <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 rounded-lg border border-[#dfe3ec] px-5 text-sm font-bold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-6 text-[12px] font-semibold text-white disabled:opacity-50"
                >
                  {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                  {editing ? "Save changes" : "Create plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FormInput({
  label,
  value,
  onChange,
  type = "text",
  maxLength,
  required = true,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="space-y-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        required={required}
        disabled={disabled}
        min={type === "number" ? 0 : undefined}
        type={type}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
      />
    </label>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 text-sm font-bold text-slate-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-blue-600"
      />
      {label}
    </label>
  );
}
