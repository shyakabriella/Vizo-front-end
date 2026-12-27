"use client";

import { useState } from "react";

import {
  Braces,
  Bot,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  FileText,
  Globe,
  KeyRound,
  ShieldCheck,
} from "lucide-react";

import type {
  TechnicalResource,
  TechnicalSeoData,
} from "./seo-technical-contract";

import {
  field,
  Feedback,
} from "./ui";

const resourceIcons = {
  sitemap: FileCode2,
  robots: FileText,
  schema: Braces,
  profile: Building2,
  llms: Bot,
  indexnow_key: KeyRound,
};

const stateLabels = {
  eligible: "Eligible — HTTP not confirmed",
  publication_required: "Publication required",
  disabled: "Disabled",
};

interface Props {
  technical?: TechnicalSeoData;
  structuredOnly?: boolean;
}

export function SeoTechnical({
  technical,
  structuredOnly = false,
}: Props) {
  const [notice, setNotice] = useState("");

  const [error, setError] =
    useState<string | null>(null);

  async function copy(value: string) {
    setError(null);
    setNotice("");

    try {
      await navigator.clipboard.writeText(value);

      setNotice("Address copied.");
    } catch {
      setError(
        "Unable to copy automatically. Select and copy the displayed address."
      );
    }
  }

  if (!technical) {
    return (
      <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
        Technical resource information is unavailable
        from the current website API.
      </p>
    );
  }

  const servingEligible =
    technical.serving_state === "eligible";

  const resources = structuredOnly
    ? technical.resources.filter(
        (item) =>
          ["schema", "profile", "llms"]
            .includes(item.key)
      )
    : technical.resources;

  function renderResource(
    resource: TechnicalResource
  ) {
    const Icon = resourceIcons[resource.key];

    const available =
      servingEligible
      && resource.state === "eligible"
      && resource.url !== null;

    return (
      <article
        key={resource.key}
        className="space-y-3 rounded-lg border border-slate-200 p-4"
      >

        <div className="flex items-start gap-3">

          <div className="rounded-lg bg-slate-100 p-2.5">
            <Icon size={19} />
          </div>

          <div className="min-w-0 flex-1">

            <h3 className="font-semibold text-slate-950">
              {resource.label}
            </h3>

            <p className="mt-1 break-all text-xs text-slate-500">
              {resource.path}
            </p>

          </div>

        </div>

        <p className="text-sm text-slate-600">
          {resource.description}
        </p>

        <div className="flex items-center gap-2 text-xs font-medium">

          {resource.http_verified
            ? <>
                <CheckCircle2 size={15} />
                HTTP verification recorded
              </>
            : stateLabels[resource.state]}

        </div>

        {available && resource.url && (
          <>

            <p className="break-all rounded-md bg-slate-50 p-2 text-xs">
              {resource.url}
            </p>

            <div className="flex flex-wrap gap-2">

              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${field} inline-flex items-center gap-2`}
              >
                <ExternalLink size={14} />
                Open resource
              </a>

              <button
                type="button"
                className={`${field} inline-flex items-center gap-2`}
                onClick={() =>
                  void copy(resource.url!)
                }
              >
                <Copy size={14} />
                Copy URL
              </button>

            </div>

          </>
        )}

      </article>
    );
  }

  return (
    <div className="space-y-5">

      <Feedback error={error} />

      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}

      {!structuredOnly && (
        <section className="space-y-3 rounded-lg border border-slate-200 p-4">

          <div className="flex items-start gap-3">

            <div className="rounded-lg bg-slate-100 p-3">
              <Globe size={20} />
            </div>

            <div className="min-w-0 flex-1">

              <h3 className="font-semibold">
                Canonical website address
              </h3>

              <p className="mt-1 text-sm text-slate-600">
                The primary address used for eligible
                public website resources.
              </p>

            </div>

          </div>

          <p className="break-all rounded-lg bg-slate-50 p-3 font-medium">
            {technical.canonical_origin
              ? `${technical.canonical_origin}/`
              : "No eligible domain configured"}
          </p>

          <p className="text-sm text-slate-600">
            {technical.serving_state === "eligible"
              ? "Website meets the recorded serving eligibility requirements."
              : technical.serving_state === "domain_required"
                ? "Configure an eligible hosting domain."
                : "Website publication is required before these resources are publicly accessible."}
          </p>

          {servingEligible && technical.canonical_origin && (
            <button
              type="button"
              className={field}
              onClick={() =>
                void copy(`${technical.canonical_origin}/`)
              }
            >
              Copy website address
            </button>
          )}

        </section>
      )}

      {structuredOnly && (
        <section className="space-y-2 rounded-lg bg-slate-50 p-4">

          <h3 className="font-semibold">
            Machine-readable business information
          </h3>

          <p className="text-sm text-slate-600">
            Vizo generates these resources from approved
            business and website facts. Update your actual
            business information to improve their accuracy.
          </p>

          <p className="text-sm text-slate-600">
            Structured data does not guarantee rich search
            results, AI citations or recommendations.
          </p>

        </section>
      )}

      <div className="space-y-1">

        <h3 className="font-semibold">
          {structuredOnly
            ? "Structured discovery resources"
            : "Website discovery resources"}
        </h3>

        <p className="text-sm text-slate-600">
          Resources become available when their
          publication and eligibility requirements
          are satisfied.
        </p>

      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        {resources.map(renderResource)}
      </div>

      <section className="space-y-2 rounded-lg border border-slate-200 p-4">

        <div className="flex items-center gap-2">

          <ShieldCheck size={18} />

          <h3 className="font-semibold">
            Live technical verification
          </h3>

        </div>

        <p className="text-sm">
          {technical.live_http_verified
            ? "Live HTTP verification has been recorded."
            : "Not measured"}
        </p>

        <p className="text-xs text-slate-600">
          Configuration eligibility is not proof of
          successful HTTP delivery, search indexing
          or AI discovery.
        </p>

      </section>

    </div>
  );
}
