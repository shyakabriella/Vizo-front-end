"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  ImageIcon,
  LoaderCircle,
  Megaphone,
  Save,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  createAdvertisingCampaign,
  getAdvertisingError,
  submitAdvertisingCampaign,
} from "@/services/advertising.service";
import { getMedia, getMediaError } from "@/services/media.service";
import type {
  AdvertisingObjective,
  AdvertisingPlatform,
  CreateAdvertisingCampaignPayload,
} from "@/types/advertising";
import type { MediaAsset } from "@/types/media";

const platforms: {
  value: AdvertisingPlatform;
  label: string;
  description: string;
}[] = [
  {
    value: "facebook",
    label: "Facebook",
    description: "Reach customers through Facebook feeds and stories.",
  },
  {
    value: "instagram",
    label: "Instagram",
    description: "Promote visual content through Instagram.",
  },
  {
    value: "google",
    label: "Google",
    description: "Reach customers searching for your services.",
  },
  {
    value: "tiktok",
    label: "TikTok",
    description: "Promote short videos to a wider audience.",
  },
];

const objectives: {
  value: AdvertisingObjective;
  label: string;
}[] = [
  { value: "brand_awareness", label: "Brand awareness" },
  { value: "website_visits", label: "Website visits" },
  { value: "whatsapp_messages", label: "WhatsApp messages" },
  { value: "phone_calls", label: "Phone calls" },
  { value: "bookings", label: "Bookings" },
  { value: "lead_generation", label: "Lead generation" },
  { value: "service_promotion", label: "Service promotion" },
];

function tomorrow(days = 1): string {
  const value = new Date();
  value.setDate(value.getDate() + days);

  return value.toISOString().slice(0, 10);
}

function money(value: number, currency: string): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "RWF" ? 0 : 2,
  }).format(value);
}

export default function CreateAdvertisingCampaignPage() {
  const router = useRouter();
  const {
    selectedBusiness,
    selectedBusinessId,
    isLoading: businessLoading,
  } = useBusinessWorkspace();

  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitAfterSave, setSubmitAfterSave] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [objective, setObjective] = useState<AdvertisingObjective>("bookings");
  const [selectedPlatforms, setSelectedPlatforms] = useState<
    AdvertisingPlatform[]
  >(["facebook", "instagram"]);
  const [shortDescription, setShortDescription] = useState("");
  const [headline, setHeadline] = useState("");
  const [adCopy, setAdCopy] = useState("");
  const [callToAction, setCallToAction] = useState("book_now");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [locations, setLocations] = useState("");
  const [gender, setGender] = useState("all");
  const [minimumAge, setMinimumAge] = useState("18");
  const [maximumAge, setMaximumAge] = useState("55");
  const [interests, setInterests] = useState("");
  const [budget, setBudget] = useState("50000");
  const [startDate, setStartDate] = useState(tomorrow(1));
  const [endDate, setEndDate] = useState(tomorrow(8));
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedBusinessId) {
      setMedia([]);
      setLoadingMedia(false);
      return;
    }

    async function loadMedia() {
      try {
        setLoadingMedia(true);
        setError("");

        const result = await getMedia(selectedBusinessId!, {
          is_active: true,
          per_page: 100,
        });

        setMedia(
          result.items.filter((item) => ["image", "video"].includes(item.type)),
        );
      } catch (requestError) {
        setError(getMediaError(requestError, "Unable to load business media."));
      } finally {
        setLoadingMedia(false);
      }
    }

    void loadMedia();
  }, [selectedBusinessId]);

  const budgetAmount = Number(budget || 0);

  const managementFee = useMemo(
    () => Math.max(5000, budgetAmount * 0.15),
    [budgetAmount],
  );

  const totalAmount = budgetAmount + managementFee;

  function togglePlatform(platform: AdvertisingPlatform) {
    setSelectedPlatforms((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform],
    );
  }

  function toggleMedia(mediaId: string) {
    setSelectedMediaIds((current) =>
      current.includes(mediaId)
        ? current.filter((item) => item !== mediaId)
        : [...current, mediaId],
    );
  }

  function validate(): string | null {
    if (!name.trim()) return "Enter the campaign name.";
    if (!selectedPlatforms.length) {
      return "Select at least one advertising platform.";
    }
    if (!shortDescription.trim()) {
      return "Enter a short campaign description.";
    }
    if (!locations.trim()) {
      return "Enter at least one target location.";
    }
    if (budgetAmount < 5000) {
      return "The advertising budget must be at least 5,000.";
    }
    if (!startDate || !endDate) {
      return "Select the campaign start and end dates.";
    }
    if (endDate < startDate) {
      return "The end date must be after the start date.";
    }
    if (!selectedMediaIds.length) {
      return "Select at least one campaign image or video.";
    }

    return null;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedBusinessId) return;

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    const payload: CreateAdvertisingCampaignPayload = {
      name: name.trim(),
      objective,
      platforms: selectedPlatforms,
      short_description: shortDescription.trim(),
      headline: headline.trim() || undefined,
      ad_copy: adCopy.trim() || undefined,
      call_to_action: callToAction || undefined,
      destination_url: destinationUrl.trim() || undefined,
      target_locations: locations
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      target_audience: {
        minimum_age: Number(minimumAge),
        maximum_age: Number(maximumAge),
        gender,
        interests: interests
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      },
      advertising_budget: budgetAmount,
      requested_start_date: startDate,
      requested_end_date: endDate,
      media_ids: selectedMediaIds,
    };

    try {
      setSaving(true);
      setError("");

      const response = await createAdvertisingCampaign(
        selectedBusinessId,
        payload,
      );

      if (submitAfterSave) {
        await submitAdvertisingCampaign(
          selectedBusinessId,
          response.data.campaign.public_id,
        );

        router.push("/dashboard/billing");
        return;
      }

      router.push("/dashboard/advertising");
    } catch (requestError) {
      setError(
        getAdvertisingError(
          requestError,
          "Unable to create the advertising campaign.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  if (businessLoading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle className="animate-spin text-blue-600" size={34} />
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <Megaphone className="mx-auto text-slate-400" size={38} />
        <h1 className="mt-4 text-xl font-black text-slate-950">
          Select a business first
        </h1>
        <Link
          href="/dashboard/advertising"
          className="mt-5 inline-flex text-sm font-black text-blue-600"
        >
          Return to Advertising
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/dashboard/advertising"
            className="inline-flex items-center gap-2 text-sm font-black text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="size-4" />
            Advertising
          </Link>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950">
            Create advertising campaign
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Tell Vizo what you want to promote. Our team will review, prepare,
            launch and monitor your campaign.
          </p>
        </div>
      </div>

      {error ? (
        <div className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="size-5 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">
              Campaign information
            </h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Campaign name
                </span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Example: October Box Braids Promotion"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500"
                />
              </label>

              <label>
                <span className="text-sm font-bold text-slate-700">
                  Objective
                </span>
                <select
                  value={objective}
                  onChange={(event) =>
                    setObjective(event.target.value as AdvertisingObjective)
                  }
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 outline-none focus:border-blue-500"
                >
                  {objectives.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="text-sm font-bold text-slate-700">
                  Call to action
                </span>
                <select
                  value={callToAction}
                  onChange={(event) => setCallToAction(event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 outline-none focus:border-blue-500"
                >
                  <option value="book_now">Book now</option>
                  <option value="learn_more">Learn more</option>
                  <option value="contact_us">Contact us</option>
                  <option value="send_message">Send message</option>
                  <option value="call_now">Call now</option>
                  <option value="shop_now">Shop now</option>
                </select>
              </label>

              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Short description
                </span>
                <textarea
                  value={shortDescription}
                  onChange={(event) => setShortDescription(event.target.value)}
                  rows={3}
                  placeholder="Briefly explain what you want to promote."
                  className="mt-2 w-full rounded-xl border border-slate-300 p-4 outline-none focus:border-blue-500"
                />
              </label>

              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Advertisement headline
                </span>
                <input
                  value={headline}
                  onChange={(event) => setHeadline(event.target.value)}
                  placeholder="Professional Box Braids in Remera"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500"
                />
              </label>

              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Advertisement message
                </span>
                <textarea
                  value={adCopy}
                  onChange={(event) => setAdCopy(event.target.value)}
                  rows={5}
                  placeholder="Write the message customers will see."
                  className="mt-2 w-full rounded-xl border border-slate-300 p-4 outline-none focus:border-blue-500"
                />
              </label>

              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Destination URL
                </span>
                <input
                  type="url"
                  value={destinationUrl}
                  onChange={(event) => setDestinationUrl(event.target.value)}
                  placeholder="https://example.com/booking"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500"
                />
              </label>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">
              Advertising platforms
            </h2>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {platforms.map((platform) => {
                const selected = selectedPlatforms.includes(platform.value);

                return (
                  <button
                    key={platform.value}
                    type="button"
                    onClick={() => togglePlatform(platform.value)}
                    className={`rounded-2xl border p-4 text-left ${
                      selected
                        ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-black text-slate-950">
                          {platform.label}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {platform.description}
                        </p>
                      </div>
                      {selected ? (
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-600 text-white">
                          <Check className="size-4" />
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">
              Target audience
            </h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Target locations
                </span>
                <input
                  value={locations}
                  onChange={(event) => setLocations(event.target.value)}
                  placeholder="Remera, Kisimenti, Kigali"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 outline-none focus:border-blue-500"
                />
                <span className="mt-1 block text-xs text-slate-400">
                  Separate multiple locations with commas.
                </span>
              </label>

              <label>
                <span className="text-sm font-bold text-slate-700">Gender</span>
                <select
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-4"
                >
                  <option value="all">All genders</option>
                  <option value="female">Women</option>
                  <option value="male">Men</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="text-sm font-bold text-slate-700">
                    Minimum age
                  </span>
                  <input
                    type="number"
                    min="18"
                    max="65"
                    value={minimumAge}
                    onChange={(event) => setMinimumAge(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4"
                  />
                </label>

                <label>
                  <span className="text-sm font-bold text-slate-700">
                    Maximum age
                  </span>
                  <input
                    type="number"
                    min="18"
                    max="65"
                    value={maximumAge}
                    onChange={(event) => setMaximumAge(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4"
                  />
                </label>
              </div>

              <label className="sm:col-span-2">
                <span className="text-sm font-bold text-slate-700">
                  Audience interests
                </span>
                <input
                  value={interests}
                  onChange={(event) => setInterests(event.target.value)}
                  placeholder="Beauty, hair styling, braids"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4"
                />
              </label>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">
              Campaign media
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose one or more active images or videos.
            </p>

            {loadingMedia ? (
              <LoaderCircle className="mt-6 animate-spin text-blue-600" />
            ) : media.length ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {media.map((item) => {
                  const selected = selectedMediaIds.includes(item.public_id);

                  return (
                    <button
                      key={item.public_id}
                      type="button"
                      onClick={() => toggleMedia(item.public_id)}
                      className={`group overflow-hidden rounded-2xl border text-left ${
                        selected
                          ? "border-blue-500 ring-2 ring-blue-100"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="relative aspect-video bg-slate-100">
                        {item.type === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.url}
                            alt={item.alt_text || item.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <video
                            src={item.url}
                            className="size-full object-cover"
                            muted
                          />
                        )}

                        {selected ? (
                          <span className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-blue-600 text-white">
                            <Check className="size-4" />
                          </span>
                        ) : null}
                      </div>

                      <div className="p-3">
                        <p className="truncate font-bold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs capitalize text-slate-400">
                          {item.type}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-8 text-center">
                <ImageIcon className="mx-auto text-slate-400" />
                <p className="mt-3 text-sm text-slate-500">
                  No active images or videos are available.
                </p>
                <Link
                  href="/dashboard/media"
                  className="mt-3 inline-flex text-sm font-black text-blue-600"
                >
                  Upload campaign media
                </Link>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-black text-slate-950">Budget and dates</h2>

            <label className="mt-5 block">
              <span className="text-sm font-bold text-slate-700">
                Advertising budget
              </span>
              <input
                type="number"
                min="5000"
                step="1000"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4"
              />
            </label>

            <label className="mt-4 block">
              <span className="text-sm font-bold text-slate-700">
                Start date
              </span>
              <input
                type="date"
                value={startDate}
                min={tomorrow(1)}
                onChange={(event) => setStartDate(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4"
              />
            </label>

            <label className="mt-4 block">
              <span className="text-sm font-bold text-slate-700">End date</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4"
              />
            </label>

            <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Advertising budget</span>
                <span className="font-black text-slate-900">
                  {money(budgetAmount, selectedBusiness.currency)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Management fee</span>
                <span className="font-black text-slate-900">
                  {money(managementFee, selectedBusiness.currency)}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-t border-slate-200 pt-3">
                <span className="font-black text-slate-900">
                  Estimated total
                </span>
                <span className="font-black text-blue-700">
                  {money(totalAmount, selectedBusiness.currency)}
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-400">
              The final amount is calculated securely by Vizo when the campaign
              is saved.
            </p>

            <div className="mt-6 grid gap-3">
              <button
                type="submit"
                disabled={saving}
                onClick={() => setSubmitAfterSave(false)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 font-black text-slate-700 disabled:opacity-50"
              >
                {saving && !submitAfterSave ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save draft
              </button>

              <button
                type="submit"
                disabled={saving}
                onClick={() => setSubmitAfterSave(true)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 font-black text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving && submitAfterSave ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Save and continue to payment
              </button>
            </div>
          </section>
        </aside>
      </div>
    </form>
  );
}
