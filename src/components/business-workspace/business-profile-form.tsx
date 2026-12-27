"use client";

import {
  ArrowLeft,
  Building2,
  Globe2,
  LoaderCircle,
  Save,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";

import {
  getBusinessError,
  getBusinessFieldErrors,
  getBusinessTypes,
} from "@/services/business.service";
import type {
  BusinessForm,
  BusinessTypeSummary,
} from "@/types/business";

interface BusinessProfileFormProps {
  title: string;
  description: string;
  submitLabel: string;
  initialValues: BusinessForm;
  onSubmit: (form: BusinessForm) => Promise<void>;
}

interface InputProps {
  label: string;
  name: keyof BusinessForm;
  value: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  error?: string;
  onChange: (
    field: keyof BusinessForm,
    value: string,
  ) => void;
}

const inputBase =
  "mt-1.5 h-10 w-full rounded-lg border bg-white px-3 " +
  "text-[13px] text-slate-800 outline-none transition " +
  "placeholder:text-slate-300";

function FormInput({
  label,
  name,
  value,
  placeholder,
  type = "text",
  required = false,
  error,
  onChange,
}: InputProps) {
  return (
    <label className="block min-w-0">
      <span className="text-[12px] font-semibold text-slate-700">
        {label}

        {required ? (
          <span className="ml-1 text-red-500">*</span>
        ) : null}
      </span>

      <input
        type={type}
        name={name}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(name, event.target.value)
        }
        className={`${inputBase} ${
          error
            ? "border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50"
            : "border-[#dfe3ec] focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
        }`}
      />

      {error ? (
        <span className="mt-1 block text-[11px] font-medium text-red-500">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
  iconClass,
}: {
  icon: typeof Building2;
  title: string;
  description: string;
  iconClass: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`grid size-8 shrink-0 place-items-center rounded-lg ${iconClass}`}
      >
        <Icon size={15} />
      </div>

      <div>
        <h2 className="text-[13px] font-semibold text-slate-800">
          {title}
        </h2>

        <p className="mt-0.5 text-[11px] text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

export function BusinessProfileForm({
  title,
  description,
  submitLabel,
  initialValues,
  onSubmit,
}: BusinessProfileFormProps) {
  const [form, setForm] =
    useState<BusinessForm>(initialValues);

  const [businessTypes, setBusinessTypes] =
    useState<BusinessTypeSummary[]>([]);

  const [loadingTypes, setLoadingTypes] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [errors, setErrors] =
    useState<Record<string, string>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          setLoadingTypes(true);
          setMessage("");

          const results =
            await getBusinessTypes();

          setBusinessTypes(results);

          if (
            !initialValues.business_type_id &&
            results[0]
          ) {
            setForm((current) => ({
              ...current,
              business_type_id: String(
                results[0].id,
              ),
            }));
          }
        } catch (error) {
          setMessage(
            getBusinessError(
              error,
              "Unable to load business types.",
            ),
          );
        } finally {
          setLoadingTypes(false);
        }
      })();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [initialValues.business_type_id]);

  function updateField(
    field: keyof BusinessForm,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => {
      const next = { ...current };

      delete next[field];

      return next;
    });
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!form.business_type_id) {
      setErrors({
        business_type_id:
          "Select a business type.",
      });

      return;
    }

    try {
      setSaving(true);
      setMessage("");
      setErrors({});

      await onSubmit(form);
    } catch (error) {
      setErrors(
        getBusinessFieldErrors(error),
      );

      setMessage(
        getBusinessError(
          error,
          "Unable to save the business.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1450px]">
      {/* PAGE TITLE */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 transition hover:text-indigo-500"
        >
          <ArrowLeft size={14} />
          Back to dashboard
        </Link>

        <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
          Business profile
        </p>

        <h1 className="mt-1.5 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">
          {title}
        </h1>

        <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">
          {description}
        </p>
      </div>

      {message ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
          {message}
        </div>
      ) : null}

      <form
        onSubmit={submit}
        className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white"
      >
        {/* FORM HEADER */}
        <div className="flex items-center justify-between gap-4 border-b border-[#edf0f5] px-5 py-3.5">
          <div>
            <h2 className="text-[13px] font-semibold text-slate-800">
              Profile settings
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-400">
              Update the information used across Vizo and connected platforms.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving || loadingTypes}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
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
              : submitLabel}
          </button>
        </div>

        <div className="grid lg:grid-cols-[1.35fr_0.85fr]">
          {/* LEFT SIDE */}
          <section className="border-b border-[#edf0f5] p-5 lg:border-b-0 lg:border-r">
            <SectionHeading
              icon={Building2}
              title="Business identity"
              description="The main information that identifies your business."
              iconClass="bg-indigo-50 text-indigo-500"
            />

            <div className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-2">
              <label className="block min-w-0">
                <span className="text-[12px] font-semibold text-slate-700">
                  Business type
                  <span className="ml-1 text-red-500">
                    *
                  </span>
                </span>

                <select
                  value={form.business_type_id}
                  required
                  disabled={loadingTypes}
                  onChange={(event) =>
                    updateField(
                      "business_type_id",
                      event.target.value,
                    )
                  }
                  className={`${inputBase} ${
                    errors.business_type_id
                      ? "border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50"
                      : "border-[#dfe3ec] focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                  }`}
                >
                  <option value="">
                    {loadingTypes
                      ? "Loading business types..."
                      : "Select business type"}
                  </option>

                  {businessTypes.map((type) => (
                    <option
                      key={type.id}
                      value={type.id}
                    >
                      {type.name}
                    </option>
                  ))}
                </select>

                {errors.business_type_id ? (
                  <span className="mt-1 block text-[11px] font-medium text-red-500">
                    {errors.business_type_id}
                  </span>
                ) : null}
              </label>

              <FormInput
                label="Business name"
                name="name"
                value={form.name}
                placeholder="Example: Aspecto Spa"
                required
                error={errors.name}
                onChange={updateField}
              />

              <FormInput
                label="Legal name"
                name="legal_name"
                value={form.legal_name}
                placeholder="Registered company name"
                error={errors.legal_name}
                onChange={updateField}
              />

              <FormInput
                label="Business email"
                name="email"
                type="email"
                value={form.email}
                placeholder="info@example.com"
                error={errors.email}
                onChange={updateField}
              />

              <div className="sm:col-span-2">
                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-slate-700">
                      Business description
                    </span>

                    <span className="text-[10px] text-slate-400">
                      {form.description.length}/5000
                    </span>
                  </div>

                  <textarea
                    value={form.description}
                    rows={4}
                    maxLength={5000}
                    placeholder="Describe what your business offers."
                    onChange={(event) =>
                      updateField(
                        "description",
                        event.target.value,
                      )
                    }
                    className={`mt-1.5 min-h-[112px] w-full resize-none rounded-lg border bg-white px-3 py-2.5 text-[13px] leading-5 text-slate-800 outline-none transition placeholder:text-slate-300 ${
                      errors.description
                        ? "border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50"
                        : "border-[#dfe3ec] focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                    }`}
                  />

                  {errors.description ? (
                    <span className="mt-1 block text-[11px] font-medium text-red-500">
                      {errors.description}
                    </span>
                  ) : null}
                </label>
              </div>
            </div>
          </section>

          {/* RIGHT SIDE */}
          <div>
            <section className="border-b border-[#edf0f5] p-5">
              <SectionHeading
                icon={Globe2}
                title="Contact & website"
                description="How customers can reach your business."
                iconClass="bg-cyan-50 text-cyan-500"
              />

              <div className="mt-4 grid gap-y-3">
                <FormInput
                  label="Phone number"
                  name="phone"
                  value={form.phone}
                  placeholder="+250 788 000 000"
                  error={errors.phone}
                  onChange={updateField}
                />

                <FormInput
                  label="WhatsApp number"
                  name="whatsapp"
                  value={form.whatsapp}
                  placeholder="+250 788 000 000"
                  error={errors.whatsapp}
                  onChange={updateField}
                />

                <FormInput
                  label="Website"
                  name="website"
                  type="url"
                  value={form.website}
                  placeholder="https://example.com"
                  error={errors.website}
                  onChange={updateField}
                />
              </div>
            </section>

            <section className="p-5">
              <SectionHeading
                icon={Settings2}
                title="Regional settings"
                description="Local defaults for this business."
                iconClass="bg-amber-50 text-amber-500"
              />

              <div className="mt-4 grid gap-x-3 gap-y-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <FormInput
                  label="Currency"
                  name="currency"
                  value={form.currency}
                  placeholder="RWF"
                  required
                  error={errors.currency}
                  onChange={updateField}
                />

                <label className="block min-w-0">
                  <span className="text-[12px] font-semibold text-slate-700">
                    Timezone
                  </span>

                  <select
                    value={form.timezone}
                    onChange={(event) =>
                      updateField(
                        "timezone",
                        event.target.value,
                      )
                    }
                    className={`${inputBase} border-[#dfe3ec] focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50`}
                  >
                    <option value="Africa/Kigali">
                      Africa/Kigali
                    </option>

                    <option value="Africa/Juba">
                      Africa/Juba
                    </option>

                    <option value="Africa/Nairobi">
                      Africa/Nairobi
                    </option>

                    <option value="Africa/Kampala">
                      Africa/Kampala
                    </option>

                    <option value="UTC">
                      UTC
                    </option>
                  </select>
                </label>

                <label className="block min-w-0">
                  <span className="text-[12px] font-semibold text-slate-700">
                    Language
                  </span>

                  <select
                    value={form.default_language}
                    onChange={(event) =>
                      updateField(
                        "default_language",
                        event.target.value,
                      )
                    }
                    className={`${inputBase} border-[#dfe3ec] focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50`}
                  >
                    <option value="en">
                      English
                    </option>

                    <option value="fr">
                      French
                    </option>

                    <option value="rw">
                      Kinyarwanda
                    </option>
                  </select>
                </label>
              </div>
            </section>
          </div>
        </div>
      </form>
    </div>
  );
}
