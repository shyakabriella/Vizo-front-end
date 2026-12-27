"use client";

import {
  BookOpenText,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Code2,
  Copy,
  ExternalLink,
  FileJson,
  Globe2,
  ImageIcon,
  Link2,
  LoaderCircle,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Save,
  Settings2,
  Store,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  activatePublication,
  getPublication,
  getPublicationError,
  pausePublication,
  regeneratePublication,
  updatePublication,
} from "@/services/publication.service";
import type {
  BusinessPublication,
  UpdatePublicationPayload,
} from "@/types/publication";

type ActionName =
  | "save"
  | "activate"
  | "pause"
  | "regenerate"
  | null;

type CopyTarget =
  | "profile"
  | "schema"
  | "llms"
  | "script"
  | null;

type PublicationForm = {
  profile_enabled: boolean;
  schema_enabled: boolean;
  llms_enabled: boolean;
  script_enabled: boolean;

  include_locations: boolean;
  include_opening_hours: boolean;
  include_offerings: boolean;
  include_knowledge: boolean;
  include_media: boolean;

  default_language: string;
  custom_domain: string;
};

const emptyForm: PublicationForm = {
  profile_enabled: true,
  schema_enabled: true,
  llms_enabled: true,
  script_enabled: true,

  include_locations: true,
  include_opening_hours: true,
  include_offerings: true,
  include_knowledge: true,
  include_media: true,

  default_language: "en",
  custom_domain: "",
};

function publicationToForm(
  publication: BusinessPublication,
): PublicationForm {
  return {
    profile_enabled:
      publication.profile_enabled,

    schema_enabled:
      publication.schema_enabled,

    llms_enabled:
      publication.llms_enabled,

    script_enabled:
      publication.script_enabled,

    include_locations:
      publication.include_locations,

    include_opening_hours:
      publication.include_opening_hours,

    include_offerings:
      publication.include_offerings,

    include_knowledge:
      publication.include_knowledge,

    include_media:
      publication.include_media,

    default_language:
      publication.default_language ||
      "en",

    custom_domain:
      publication.custom_domain ?? "",
  };
}

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "en",
    {
      dateStyle: "medium",
      timeStyle: "short",
    },
  ).format(date);
}

function ToggleSetting({
  title,
  description,
  enabled,
  onChange,
  icon,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onChange: (
    value: boolean,
  ) => void;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`grid size-9 shrink-0 place-items-center rounded-lg ${
            enabled
              ? "bg-indigo-50 text-indigo-500"
              : "bg-slate-100 text-slate-400"
          }`}
        >
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-slate-800">
            {title}
          </p>

          <p className="mt-0.5 text-[13px] leading-5 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() =>
          onChange(!enabled)
        }
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          enabled
            ? "bg-indigo-500"
            : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 size-4 rounded-full bg-white shadow-sm transition ${
            enabled
              ? "left-6"
              : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function EndpointRow({
  title,
  description,
  url,
  target,
  copied,
  onCopy,
}: {
  title: string;
  description: string;
  url: string;
  target: Exclude<
    CopyTarget,
    null
  >;
  copied: CopyTarget;
  onCopy: (
    value: string,
    target: Exclude<
      CopyTarget,
      null
    >,
  ) => Promise<void>;
}) {
  return (
    <div className="grid gap-3 px-5 py-3.5 lg:grid-cols-[210px_minmax(0,1fr)_90px] lg:items-center">
      <div>
        <p className="text-[14px] font-semibold text-slate-800">
          {title}
        </p>

        <p className="mt-0.5 text-[12px] leading-4 text-slate-400">
          {description}
        </p>
      </div>

      <div className="min-w-0 rounded-lg bg-slate-50 px-3 py-2">
        <code className="block break-all font-mono text-[12px] leading-4 text-slate-600">
          {url}
        </code>
      </div>

      <div className="flex items-center gap-1 lg:justify-end">
        <button
          type="button"
          title="Copy URL"
          onClick={() =>
            void onCopy(
              url,
              target,
            )
          }
          className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-500"
        >
          {copied === target ? (
            <Check size={13} />
          ) : (
            <Copy size={13} />
          )}
        </button>

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          title={`Open ${title}`}
          className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ExternalLink
            size={13}
          />
        </a>
      </div>
    </div>
  );
}

export default function PublicationPage() {
  const {
    selectedBusiness,
    isLoading: businessLoading,
  } =
    useBusinessWorkspace();

  const [
    publication,
    setPublication,
  ] =
    useState<BusinessPublication | null>(
      null,
    );

  const [form, setForm] =
    useState<PublicationForm>(
      emptyForm,
    );

  const [loading, setLoading] =
    useState(true);

  const [action, setAction] =
    useState<ActionName>(null);

  const [copied, setCopied] =
    useState<CopyTarget>(null);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const loadPublication =
    useCallback(async () => {
      if (!selectedBusiness) {
        setPublication(null);
        setForm(emptyForm);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result =
          await getPublication(
            selectedBusiness.public_id,
          );

        setPublication(result);
        setForm(
          publicationToForm(
            result,
          ),
        );
      } catch (requestError) {
        setError(
          getPublicationError(
            requestError,
            "Unable to load publication settings.",
          ),
        );
      } finally {
        setLoading(false);
      }
    }, [selectedBusiness]);

  useEffect(() => {
    const initialLoad =
      window.setTimeout(() => {
        void loadPublication();
      }, 0);

    return () =>
      window.clearTimeout(
        initialLoad,
      );
  }, [loadPublication]);

  function updateField<
    K extends keyof PublicationForm,
  >(
    field: K,
    value: PublicationForm[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function applyPublication(
    next: BusinessPublication,
  ) {
    setPublication(next);

    setForm(
      publicationToForm(next),
    );
  }

  async function saveSettings() {
    if (!selectedBusiness) {
      return;
    }

    try {
      setAction("save");
      setError("");
      setMessage("");

      const payload: UpdatePublicationPayload =
        {
          profile_enabled:
            form.profile_enabled,

          schema_enabled:
            form.schema_enabled,

          llms_enabled:
            form.llms_enabled,

          script_enabled:
            form.script_enabled,

          include_locations:
            form.include_locations,

          include_opening_hours:
            form.include_opening_hours,

          include_offerings:
            form.include_offerings,

          include_knowledge:
            form.include_knowledge,

          include_media:
            form.include_media,

          default_language:
            form.default_language,

          custom_domain:
            form.custom_domain.trim() ||
            null,
        };

      const response =
        await updatePublication(
          selectedBusiness.public_id,
          payload,
        );

      applyPublication(
        response.data.publication,
      );

      setMessage(
        response.message ??
          "Publication settings saved successfully.",
      );
    } catch (requestError) {
      setError(
        getPublicationError(
          requestError,
          "Publication settings could not be saved.",
        ),
      );
    } finally {
      setAction(null);
    }
  }

  async function runPublicationAction(
    nextAction:
      | "activate"
      | "pause"
      | "regenerate",
  ) {
    if (!selectedBusiness) {
      return;
    }

    try {
      setAction(nextAction);
      setMessage("");
      setError("");

      const response =
        nextAction === "activate"
          ? await activatePublication(
              selectedBusiness.public_id,
            )
          : nextAction === "pause"
            ? await pausePublication(
                selectedBusiness.public_id,
              )
            : await regeneratePublication(
                selectedBusiness.public_id,
              );

      applyPublication(
        response.data.publication,
      );

      setMessage(
        response.message ??
          "Publication updated successfully.",
      );
    } catch (requestError) {
      setError(
        getPublicationError(
          requestError,
          "The publication action could not be completed.",
        ),
      );
    } finally {
      setAction(null);
    }
  }

  async function copyValue(
    value: string,
    target: Exclude<
      CopyTarget,
      null
    >,
  ) {
    try {
      await navigator.clipboard.writeText(
        value,
      );

      setCopied(target);

      window.setTimeout(() => {
        setCopied((current) =>
          current === target
            ? null
            : current,
        );
      }, 1800);
    } catch {
      setError(
        "Your browser could not copy the value automatically.",
      );
    }
  }

  if (
    businessLoading ||
    loading
  ) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-indigo-500"
            size={26}
          />

          <p className="mt-3 text-[14px] font-medium text-slate-500">
            Loading publication...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center">
        <Globe2
          className="mx-auto text-indigo-400"
          size={30}
        />

        <h1 className="mt-3 text-[17px] font-semibold text-slate-900">
          No business selected
        </h1>

        <p className="mt-1 text-[14px] text-slate-500">
          Select a business before
          managing publication.
        </p>
      </div>
    );
  }

  if (!publication) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-[16px] font-semibold text-red-700">
          Publication could not be
          loaded.
        </p>

        <p className="mt-1 text-[14px] text-red-600">
          {error ||
            "Please try again."}
        </p>

        <button
          type="button"
          onClick={() =>
            void loadPublication()
          }
          className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-[13px] font-semibold text-white"
        >
          <RefreshCw size={13} />
          Try again
        </button>
      </div>
    );
  }

  const active =
    publication.status ===
    "active";

  const verified =
    publication.verification_status ===
    "verified";

  const busy =
    action !== null;

  return (
    <div className="mx-auto max-w-[1500px] pb-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Publication
          </p>

          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] text-slate-900">
            Publish{" "}
            {selectedBusiness.name}
          </h1>

          <p className="mt-1.5 max-w-3xl text-[14px] leading-5 text-slate-500">
            Control what Vizo makes
            publicly available to
            search engines, AI systems
            and your connected website.
          </p>
        </div>

        <div
          className={`inline-flex h-10 w-fit items-center gap-2 rounded-lg px-3 text-[13px] font-semibold capitalize ${
            active
              ? "bg-emerald-50 text-emerald-600"
              : "bg-amber-50 text-amber-600"
          }`}
        >
          {active ? (
            <CheckCircle2
              size={14}
            />
          ) : (
            <CircleAlert size={14} />
          )}

          {publication.status}
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[14px] font-medium text-red-600">
          {error}
        </div>
      ) : null}

      {/* STATUS / ACTION BAR */}
      <section className="mt-5 flex flex-col gap-4 rounded-xl border border-[#e2e5ed] bg-white px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`grid size-10 shrink-0 place-items-center rounded-lg ${
              active
                ? "bg-emerald-50 text-emerald-600"
                : "bg-amber-50 text-amber-600"
            }`}
          >
            {active ? (
              <CheckCircle2
                size={18}
              />
            ) : (
              <CircleAlert
                size={18}
              />
            )}
          </div>

          <div>
            <p className="text-[13px] font-medium text-slate-500">
              Publication status
            </p>

            <p className="mt-0.5 text-[17px] font-semibold capitalize text-slate-900">
              {publication.status}
            </p>

            <p className="mt-1 text-[13px] text-slate-500">
              {active
                ? "Enabled business information is publicly available."
                : "Publication is currently not publicly active."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={
              busy || !active
            }
            onClick={() =>
              void runPublicationAction(
                "regenerate",
              )
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
          >
            {action ===
            "regenerate" ? (
              <LoaderCircle
                className="animate-spin"
                size={13}
              />
            ) : (
              <RefreshCw
                size={13}
              />
            )}

            Regenerate
          </button>

          {active ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runPublicationAction(
                  "pause",
                )
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-amber-50 px-4 text-[13px] font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
            >
              {action === "pause" ? (
                <LoaderCircle
                  className="animate-spin"
                  size={13}
                />
              ) : (
                <Pause size={13} />
              )}

              Pause publication
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runPublicationAction(
                  "activate",
                )
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-[13px] font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
            >
              {action ===
              "activate" ? (
                <LoaderCircle
                  className="animate-spin"
                  size={13}
                />
              ) : (
                <Play size={13} />
              )}

              Activate publication
            </button>
          )}
        </div>
      </section>

      {/* MAIN WORKSPACE */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_370px]">
        {/* LEFT */}
        <section className="overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
            <div>
              <h2 className="text-[16px] font-semibold text-slate-800">
                Publication settings
              </h2>

              <p className="mt-0.5 text-[13px] text-slate-500">
                Choose public formats
                and the business
                information they
                contain.
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void saveSettings()
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[13px] font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
            >
              {action === "save" ? (
                <LoaderCircle
                  className="animate-spin"
                  size={13}
                />
              ) : (
                <Save size={13} />
              )}

              Save settings
            </button>
          </div>

          {/* FORMATS */}
          <div className="border-b border-[#edf0f5]">
            <div className="bg-slate-50/50 px-5 py-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Public formats
              </p>
            </div>

            <div className="grid md:grid-cols-2 md:divide-x md:divide-[#edf0f5]">
              <div className="divide-y divide-[#edf0f5]">
                <ToggleSetting
                  title="Business profile"
                  description="Publish the complete public business profile."
                  enabled={
                    form.profile_enabled
                  }
                  onChange={(value) =>
                    updateField(
                      "profile_enabled",
                      value,
                    )
                  }
                  icon={
                    <Store size={15} />
                  }
                />

                <ToggleSetting
                  title="AI information"
                  description="Publish llms.txt for AI discovery."
                  enabled={
                    form.llms_enabled
                  }
                  onChange={(value) =>
                    updateField(
                      "llms_enabled",
                      value,
                    )
                  }
                  icon={
                    <FileJson
                      size={15}
                    />
                  }
                />
              </div>

              <div className="divide-y divide-[#edf0f5]">
                <ToggleSetting
                  title="Schema.org data"
                  description="Publish structured JSON-LD for search engines."
                  enabled={
                    form.schema_enabled
                  }
                  onChange={(value) =>
                    updateField(
                      "schema_enabled",
                      value,
                    )
                  }
                  icon={
                    <Code2 size={15} />
                  }
                />

                <ToggleSetting
                  title="Website Connect script"
                  description="Allow the Vizo script to run on your website."
                  enabled={
                    form.script_enabled
                  }
                  onChange={(value) =>
                    updateField(
                      "script_enabled",
                      value,
                    )
                  }
                  icon={
                    <Globe2
                      size={15}
                    />
                  }
                />
              </div>
            </div>
          </div>

          {/* INCLUDED CONTENT */}
          <div>
            <div className="bg-slate-50/50 px-5 py-2.5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Information included
              </p>
            </div>

            <div className="grid md:grid-cols-2 md:divide-x md:divide-[#edf0f5]">
              <div className="divide-y divide-[#edf0f5]">
                <ToggleSetting
                  title="Locations"
                  description="Publish branches, addresses and location details."
                  enabled={
                    form.include_locations
                  }
                  onChange={(value) =>
                    updateField(
                      "include_locations",
                      value,
                    )
                  }
                  icon={
                    <MapPin size={15} />
                  }
                />

                <ToggleSetting
                  title="Services & prices"
                  description="Publish available services and pricing."
                  enabled={
                    form.include_offerings
                  }
                  onChange={(value) =>
                    updateField(
                      "include_offerings",
                      value,
                    )
                  }
                  icon={
                    <Store size={15} />
                  }
                />

                <ToggleSetting
                  title="Media"
                  description="Include active business media."
                  enabled={
                    form.include_media
                  }
                  onChange={(value) =>
                    updateField(
                      "include_media",
                      value,
                    )
                  }
                  icon={
                    <ImageIcon
                      size={15}
                    />
                  }
                />
              </div>

              <div className="divide-y divide-[#edf0f5]">
                <ToggleSetting
                  title="Opening hours"
                  description="Publish regular business opening times."
                  enabled={
                    form.include_opening_hours
                  }
                  onChange={(value) =>
                    updateField(
                      "include_opening_hours",
                      value,
                    )
                  }
                  icon={
                    <Clock3
                      size={15}
                    />
                  }
                />

                <ToggleSetting
                  title="Knowledge entries"
                  description="Publish FAQs, policies and business facts."
                  enabled={
                    form.include_knowledge
                  }
                  onChange={(value) =>
                    updateField(
                      "include_knowledge",
                      value,
                    )
                  }
                  icon={
                    <BookOpenText
                      size={15}
                    />
                  }
                />
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="space-y-4">
          {/* INFO */}
          <section className="overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
            <div className="flex items-center gap-3 border-b border-[#edf0f5] px-4 py-3">
              <div className="grid size-9 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
                <Globe2 size={15} />
              </div>

              <div>
                <h2 className="text-[14px] font-semibold text-slate-800">
                  Publication information
                </h2>
              </div>
            </div>

            <dl className="divide-y divide-[#edf0f5]">
              <div className="px-4 py-3">
                <dt className="text-[12px] font-medium text-slate-400">
                  Site ID
                </dt>

                <dd className="mt-1 break-all text-[14px] font-semibold text-slate-800">
                  {publication.site_id}
                </dd>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[#edf0f5]">
                <div className="px-4 py-3">
                  <dt className="text-[12px] font-medium text-slate-400">
                    Published
                  </dt>

                  <dd className="mt-1 text-[13px] font-semibold leading-4 text-slate-700">
                    {formatDate(
                      publication.published_at,
                    )}
                  </dd>
                </div>

                <div className="px-4 py-3">
                  <dt className="text-[12px] font-medium text-slate-400">
                    Last generated
                  </dt>

                  <dd className="mt-1 text-[13px] font-semibold leading-4 text-slate-700">
                    {formatDate(
                      publication.last_generated_at,
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-3">
                <div>
                  <dt className="text-[12px] font-medium text-slate-400">
                    Website verification
                  </dt>

                  <dd className="mt-1 text-[14px] font-semibold text-slate-800">
                    {verified
                      ? "Verified"
                      : publication.verification_status}
                  </dd>
                </div>

                <span
                  className={`size-2 rounded-full ${
                    verified
                      ? "bg-emerald-500"
                      : "bg-amber-400"
                  }`}
                />
              </div>
            </dl>
          </section>

          {/* DEFAULTS */}
          <section className="overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
            <div className="flex items-center gap-3 border-b border-[#edf0f5] px-4 py-3">
              <div className="grid size-9 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <Settings2
                  size={15}
                />
              </div>

              <div>
                <h2 className="text-[14px] font-semibold text-slate-800">
                  Publication defaults
                </h2>
              </div>
            </div>

            <div className="space-y-3 p-4">
              <label className="block">
                <span className="text-[13px] font-semibold text-slate-600">
                  Default language
                </span>

                <select
                  value={
                    form.default_language
                  }
                  onChange={(event) =>
                    updateField(
                      "default_language",
                      event.target.value,
                    )
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] bg-white px-3 text-[14px] text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                >
                  <option value="en">
                    English
                  </option>

                  <option value="rw">
                    Kinyarwanda
                  </option>

                  <option value="fr">
                    French
                  </option>

                  <option value="sw">
                    Swahili
                  </option>
                </select>
              </label>

              <label className="block">
                <span className="text-[13px] font-semibold text-slate-600">
                  Custom domain
                </span>

                <input
                  type="text"
                  value={
                    form.custom_domain
                  }
                  placeholder="Optional custom domain"
                  onChange={(event) =>
                    updateField(
                      "custom_domain",
                      event.target.value,
                    )
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] bg-white px-3 text-[14px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
                />

                <p className="mt-1.5 text-[12px] leading-4 text-slate-400">
                  Leave empty to use
                  the default Vizo
                  publication domain.
                </p>
              </label>
            </div>
          </section>
        </div>
      </div>

      {/* ENDPOINTS */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
          <div>
            <h2 className="text-[16px] font-semibold text-slate-800">
              Public endpoints
            </h2>

            <p className="mt-0.5 text-[13px] text-slate-500">
              Generated publication
              resources available from
              Vizo.
            </p>
          </div>

          <Link2
            size={17}
            className="text-indigo-500"
          />
        </div>

        <div className="divide-y divide-[#edf0f5]">
          <EndpointRow
            title="Business profile"
            description="Machine-readable business profile."
            url={
              publication.urls
                .profile
            }
            target="profile"
            copied={copied}
            onCopy={copyValue}
          />

          <EndpointRow
            title="Schema.org data"
            description="Structured JSON-LD for search engines."
            url={
              publication.urls
                .schema
            }
            target="schema"
            copied={copied}
            onCopy={copyValue}
          />

          <EndpointRow
            title="AI information"
            description="AI-readable llms.txt information."
            url={
              publication.urls.llms
            }
            target="llms"
            copied={copied}
            onCopy={copyValue}
          />

          <EndpointRow
            title="Connect script"
            description="Website integration JavaScript."
            url={
              publication.urls
                .script
            }
            target="script"
            copied={copied}
            onCopy={copyValue}
          />
        </div>
      </section>

      {/* SUCCESS MODAL */}
      {message ? (
        <div
          className="fixed inset-0 z-[130] grid place-items-center bg-slate-950/30 px-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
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
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100"
            >
              <X size={16} />
            </button>

            <div className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2
                size={22}
              />
            </div>

            <h2 className="mt-4 text-[18px] font-semibold text-slate-900">
              Publication updated
            </h2>

            <p className="mt-2 text-[14px] leading-5 text-slate-500">
              {message}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setMessage("")
                }
                className="h-10 rounded-lg bg-indigo-500 px-5 text-[14px] font-semibold text-white transition hover:bg-indigo-600"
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
