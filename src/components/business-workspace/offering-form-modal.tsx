"use client";

import {
  ImagePlus,
  Sparkles,
  LoaderCircle,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useState,
  useRef,
  useEffect,
} from "react";

import { api, getApiErrorMessage } from "@/lib/api";
import { ServiceImageSearch } from "./service-image-search";

import type {
  Offering,
  OfferingCategory,
  OfferingForm,
  OfferingPricingType,
  OfferingType,
} from "@/types/offering";

interface Props {
  businessId: string;
  offering: Offering | null;
  categories: OfferingCategory[];
  currency: string;
  saving: boolean;
  errors: Record<string, string>;
  onClose: () => void;
  onSave: (
    form: OfferingForm,
  ) => Promise<void>;
}

function makeForm(
  offering: Offering | null,
  currency: string,
): OfferingForm {
  return {
    category_public_id:
      offering?.category?.public_id ?? "",
    type:
      offering?.type ?? "service",
    name:
      offering?.name ?? "",
    short_description:
      offering?.short_description ?? "",
    description:
      offering?.description ?? "",
    pricing_type:
      offering?.pricing_type ?? "fixed",
    price:
      offering?.price ?? "",
    price_min:
      offering?.price_min ?? "",
    price_max:
      offering?.price_max ?? "",
    currency:
      offering?.currency ?? currency,
    unit:
      offering?.unit ?? "service",
    duration_minutes: String(
      offering?.duration_minutes ?? 60,
    ),
    image: null,
    remove_image: false,
    action_url:
      offering?.action_url ?? "",
    is_available:
      offering?.is_available ?? true,
    sort_order: String(
      offering?.sort_order ?? 0,
    ),
  };
}

const inputClass =
  "mt-1.5 h-9 w-full rounded-lg border border-[#dfe3ec] " +
  "bg-white px-3 text-[12px] text-slate-700 outline-none transition " +
  "placeholder:text-slate-300 focus:border-indigo-300 " +
  "focus:ring-2 focus:ring-indigo-50";

const labelClass =
  "text-[11px] font-semibold text-slate-600";

export function OfferingFormModal({
  businessId,
  offering,
  categories,
  currency,
  saving,
  errors,
  onClose,
  onSave,
}: Props) {
  const [form, setForm] =
    useState<OfferingForm>(() =>
      makeForm(offering, currency),
    );

  const [
    imagePreview,
    setImagePreview,
  ] = useState<string | null>(
    offering?.image_url ?? null,
  );

  const [
    imageError,
    setImageError,
  ] = useState("");

  const endpoint = `/businesses/${businessId}/offering-assistant`;
  const [drafting, setDrafting] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const request = useRef<AbortController | null>(null);
  const generatedName = useRef("");
  const edited = useRef(new Set<string>());

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => () => {
    if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  async function draft(manual: boolean) {
    const name = form.name.trim();
    if (name.length < 2 || saving || request.current) return;
    if (!manual && (offering || form.short_description || form.description || edited.current.size)) return;
    if (manual && (form.description || form.short_description || edited.current.size || offering)
      && !window.confirm("Replace duration and both descriptions with a new AI draft?")) return;
    const controller = new AbortController();
    request.current = controller;
    setDrafting(true);
    setNotice("");
    try {
      const { data } = await api.post<{ duration_minutes: number; short_description: string; description: string }>(
        endpoint + "/draft", { name }, { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setForm(current => ({
        ...current,
        duration_minutes: String(data.duration_minutes),
        short_description: data.short_description,
        description: data.description,
      }));
      generatedName.current = name;
      setNotice("Review the estimated duration and descriptions before saving.");
    } catch (error) {
      if (!controller.signal.aborted) setNotice(getApiErrorMessage(error, "Could not generate details. Try again."));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setDrafting(false);
      }
    }
  }

  function update(
    field: keyof OfferingForm,
    value: string | boolean,
  ) {
    if (["name", "duration_minutes", "short_description", "description"].includes(field)) {
      if (field === "name" && generatedName.current && value !== generatedName.current && !offering && !edited.current.size) {
        generatedName.current = "";
        setForm(current => ({ ...current, duration_minutes: "60", short_description: "", description: "" }));
      }
      if (field !== "name") edited.current.add(field);
      request.current?.abort();
      request.current = null;
      setDrafting(false);
      setNotice("");
    }
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function selectImage(
    file: File | null,
  ) {
    setImageError("");

    if (!file) {
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (
      !allowedTypes.includes(
        file.type,
      )
    ) {
      setImageError(
        "Choose a JPG, PNG or WebP image.",
      );
      return;
    }

    if (
      file.size >
      5 * 1024 * 1024
    ) {
      setImageError(
        "The image must not be larger than 5 MB.",
      );
      return;
    }

    if (
      imagePreview?.startsWith(
        "blob:",
      )
    ) {
      URL.revokeObjectURL(
        imagePreview,
      );
    }

    setForm((current) => ({
      ...current,
      image: file,
      remove_image: false,
    }));

    setImagePreview(
      URL.createObjectURL(file),
    );
  }

  function removeImage() {
    if (
      imagePreview?.startsWith(
        "blob:",
      )
    ) {
      URL.revokeObjectURL(
        imagePreview,
      );
    }

    setForm((current) => ({
      ...current,
      image: null,
      remove_image: Boolean(
        offering?.image_url,
      ),
    }));

    setImagePreview(null);
    setImageError("");
  }

  function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (!request.current && !imageBusy && !saving) void onSave(form);
  }

  return (
    <div className="fixed inset-0 z-[110] overflow-y-auto bg-slate-950/45 px-4 py-5 backdrop-blur-[2px]">
      <div className="flex min-h-full items-center justify-center">
        <form
          onSubmit={submit}
          className="w-full max-w-[1120px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15"
        >
          {/* HEADER */}
          <header className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
                Services and prices
              </p>

              <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.01em] text-slate-900">
                {offering
                  ? `Edit ${offering.name}`
                  : "Add service"}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>
          </header>

          {/* CONTENT */}
          <div className="grid gap-4 p-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)]">
            {/* LEFT */}
            <div className="space-y-4">
              {/* BASIC DETAILS CARD */}
              <section className="rounded-xl border border-[#e5e8ef]">
                <div className="border-b border-[#edf0f5] px-4 py-2.5">
                  <h3 className="text-[12px] font-semibold text-slate-800">
                    Service details
                  </h3>

                  <p className="mt-0.5 text-[10px] text-slate-400">
                    Main information customers will see.
                  </p>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-2">
                  <div className="min-w-0">
                  <label>
                    <span className={labelClass}>
                      Service name
                    </span>

                    <input
                      required
                      maxLength={200}
                      onBlur={() => void draft(false)}
                      value={form.name}
                      placeholder="Bridal makeup"
                      onChange={(event) =>
                        update(
                          "name",
                          event.target.value,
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
                  <button type="button" disabled={drafting || saving || form.name.trim().length < 2}
                    onClick={() => void draft(true)}
                    className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 disabled:opacity-60">
                    {drafting ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    {drafting ? "Drafting details…" : "Generate with AI"}
                  </button>
                  <p role="status" className="mt-1 text-xs text-slate-500">
                    {notice || (!offering && !form.description && "Leave the name field to auto-fill duration and descriptions.")}
                  </p>
                  </div>

                  <label>
                    <span className={labelClass}>
                      Category
                    </span>

                    <select
                      value={
                        form.category_public_id
                      }
                      onChange={(event) =>
                        update(
                          "category_public_id",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="">
                        No category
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
                  </label>

                  <label>
                    <span className={labelClass}>
                      Offering type
                    </span>

                    <select
                      value={form.type}
                      onChange={(event) =>
                        update(
                          "type",
                          event.target
                            .value as OfferingType,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="service">
                        Service
                      </option>
                      <option value="product">
                        Product
                      </option>
                      <option value="package">
                        Package
                      </option>
                      <option value="experience">
                        Experience
                      </option>
                      <option value="menu_item">
                        Menu item
                      </option>
                      <option value="room">
                        Room
                      </option>
                      <option value="other">
                        Other
                      </option>
                    </select>
                  </label>

                  <label>
                    <span className={labelClass}>
                      Duration
                    </span>

                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        value={
                          form.duration_minutes
                        }
                        onChange={(event) =>
                          update(
                            "duration_minutes",
                            event.target.value,
                          )
                        }
                        className={`${inputClass} pr-16`}
                      />

                      <span className="pointer-events-none absolute right-3 top-[15px] text-[9px] text-slate-400">
                        minutes
                      </span>
                    </div>
                  </label>

                  <label className="sm:col-span-2">
                    <span className={labelClass}>
                      Short description
                    </span>

                    <input
                      maxLength={500}
                      value={
                        form.short_description
                      }
                      placeholder="Short summary shown in search results."
                      onChange={(event) =>
                        update(
                          "short_description",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <span className={labelClass}>
                        Full description
                      </span>

                      <span className="text-[9px] text-slate-400">
                        {
                          form.description
                            .length
                        }{" "}
                        characters
                      </span>
                    </div>

                    <textarea
                      rows={3}
                      value={form.description}
                      placeholder="Explain what is included in this service."
                      onChange={(event) =>
                        update(
                          "description",
                          event.target.value,
                        )
                      }
                      className="mt-1.5 min-h-[82px] w-full resize-none rounded-lg border border-[#dfe3ec] bg-white px-3 py-2 text-[12px] leading-5 text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                    />
                  </label>
                </div>
              </section>

              {/* BOOKING CARD */}
              <section className="rounded-xl border border-[#e5e8ef]">
                <div className="grid gap-3 p-4 sm:grid-cols-[1fr_120px]">
                  <label>
                    <span className={labelClass}>
                      Booking or action URL
                    </span>

                    <input
                      type="url"
                      value={form.action_url}
                      placeholder="https://..."
                      onChange={(event) =>
                        update(
                          "action_url",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>
                      Sort order
                    </span>

                    <input
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={(event) =>
                        update(
                          "sort_order",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </section>
            </div>

            {/* RIGHT */}
            <div className="space-y-4">
              {/* IMAGE CARD */}
              <section className="overflow-hidden rounded-xl border border-[#e5e8ef]">
                <div className="border-b border-[#edf0f5] px-4 py-2.5">
                  <h3 className="text-[12px] font-semibold text-slate-800">
                    Service image
                  </h3>

                  <p className="mt-0.5 text-[10px] text-slate-400">
                    JPG, PNG or WebP · max 5 MB
                  </p>
                </div>

                <div className="p-4">
                  <div className="relative h-[155px] overflow-hidden rounded-lg bg-slate-100">
                    {imagePreview ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={imagePreview}
                        alt="Service preview"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-slate-400">
                        <div className="text-center">
                          <ImagePlus
                            className="mx-auto"
                            size={25}
                          />

                          <p className="mt-2 text-[11px] font-medium">
                            No image selected
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-50 px-3 text-[10px] font-semibold text-indigo-600 transition hover:bg-indigo-100">
                      <ImagePlus size={12} />

                      {imagePreview
                        ? "Change image"
                        : "Choose image"}

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(event) =>
                          selectImage(
                            event.target
                              .files?.[0] ??
                              null,
                          )
                        }
                      />
                    </label>

                    {imagePreview ? (
                      <button
                        type="button"
                        onClick={removeImage}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-[10px] font-semibold text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2
                          size={12}
                        />
                        Remove
                      </button>
                    ) : null}
                  </div>

                  <ServiceImageSearch key={form.name.trim()} name={form.name.trim()} endpoint={endpoint}
                    select={selectImage} busy={imageBusy} onBusy={setImageBusy} />
                  {imageError ||
                  errors.image ? (
                    <p className="mt-2 text-[10px] font-medium text-red-500">
                      {imageError ||
                        errors.image}
                    </p>
                  ) : null}
                </div>
              </section>

              {/* PRICING CARD */}
              <section className="rounded-xl border border-[#e5e8ef]">
                <div className="border-b border-[#edf0f5] px-4 py-2.5">
                  <h3 className="text-[12px] font-semibold text-slate-800">
                    Pricing
                  </h3>

                  <p className="mt-0.5 text-[10px] text-slate-400">
                    Choose how this service is priced.
                  </p>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-2">
                  <label className="sm:col-span-1 lg:col-span-2">
                    <span className={labelClass}>
                      Pricing type
                    </span>

                    <select
                      value={
                        form.pricing_type
                      }
                      onChange={(event) =>
                        update(
                          "pricing_type",
                          event.target
                            .value as OfferingPricingType,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="fixed">
                        Fixed price
                      </option>

                      <option value="from">
                        Starting from
                      </option>

                      <option value="range">
                        Price range
                      </option>

                      <option value="free">
                        Free
                      </option>

                      <option value="contact">
                        Contact for price
                      </option>
                    </select>
                  </label>

                  <label>
                    <span className={labelClass}>
                      Currency
                    </span>

                    <input
                      required
                      maxLength={3}
                      value={form.currency}
                      onChange={(event) =>
                        update(
                          "currency",
                          event.target.value.toUpperCase(),
                        )
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>
                      Unit
                    </span>

                    <input
                      value={form.unit}
                      placeholder="service"
                      onChange={(event) =>
                        update(
                          "unit",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    />
                  </label>

                  {form.pricing_type ===
                  "fixed" ? (
                    <label className="sm:col-span-3 lg:col-span-2">
                      <span className={labelClass}>
                        Price
                      </span>

                      <input
                        type="number"
                        min="0"
                        required
                        value={form.price}
                        onChange={(event) =>
                          update(
                            "price",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                      />

                      {errors.price ? (
                        <span className="mt-1 block text-[10px] text-red-500">
                          {errors.price}
                        </span>
                      ) : null}
                    </label>
                  ) : null}

                  {form.pricing_type ===
                  "from" ? (
                    <label className="sm:col-span-3 lg:col-span-2">
                      <span className={labelClass}>
                        Starting price
                      </span>

                      <input
                        type="number"
                        min="0"
                        required
                        value={
                          form.price_min
                        }
                        onChange={(event) =>
                          update(
                            "price_min",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                  ) : null}

                  {form.pricing_type ===
                  "range" ? (
                    <>
                      <label>
                        <span className={labelClass}>
                          Minimum
                        </span>

                        <input
                          type="number"
                          min="0"
                          required
                          value={
                            form.price_min
                          }
                          onChange={(event) =>
                            update(
                              "price_min",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>

                      <label>
                        <span className={labelClass}>
                          Maximum
                        </span>

                        <input
                          type="number"
                          min="0"
                          required
                          value={
                            form.price_max
                          }
                          onChange={(event) =>
                            update(
                              "price_max",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>
                    </>
                  ) : null}
                </div>
              </section>

              {/* AVAILABILITY */}
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e5e8ef] px-4 py-3">
                <div>
                  <p className="text-[11px] font-semibold text-slate-700">
                    Service available
                  </p>

                  <p className="mt-0.5 text-[9px] text-slate-400">
                    Customers can currently request this service.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={
                    form.is_available
                  }
                  onChange={(event) =>
                    update(
                      "is_available",
                      event.target.checked,
                    )
                  }
                  className="size-4 accent-indigo-500"
                />
              </label>
            </div>
          </div>

          {/* FOOTER */}
          <footer className="flex items-center justify-end gap-2 border-t border-[#edf0f5] bg-slate-50/60 px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || drafting || imageBusy}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[11px] font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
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
                : "Save service"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
