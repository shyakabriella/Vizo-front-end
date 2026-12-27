"use client";

import {
  Check,
  CheckCircle2,
  CircleAlert,
  Code2,
  Copy,
  ExternalLink,
  Globe2,
  Link2,
  LoaderCircle,
  RefreshCw,
  ServerCog,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  getPublication,
  getPublicationError,
  makeConnectScriptTag,
  verifyWebsiteInstallation,
} from "@/services/publication.service";
import type {
  BusinessPublication,
  InstallationVerification,
} from "@/types/publication";

type CopyTarget =
  | "script"
  | "profile"
  | "schema"
  | "llms"
  | "site"
  | null;

function verificationFromPublication(
  publication: BusinessPublication,
): InstallationVerification {
  return {
    status:
      publication.verification_status ??
      "pending",

    website_reachable:
      publication.website_reachable ??
      false,

    script_verified:
      publication.script_verified ??
      false,

    llms_verified:
      publication.llms_verified ??
      false,

    script_verified_at:
      publication.script_verified_at ??
      null,

    llms_verified_at:
      publication.llms_verified_at ??
      null,

    last_verified_at:
      publication.last_verified_at ??
      null,

    results:
      publication.verification_results ??
      null,

    error:
      publication.verification_error ??
      null,
  };
}

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return "Not checked yet";
  }

  const date =
    new Date(value);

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

function VerificationItem({
  label,
  description,
  verified,
}: {
  label: string;
  description: string;
  verified: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 px-5 py-4">
      <div
        className={`grid size-9 shrink-0 place-items-center rounded-lg ${
          verified
            ? "bg-emerald-50 text-emerald-600"
            : "bg-slate-100 text-slate-400"
        }`}
      >
        {verified ? (
          <Check size={15} />
        ) : (
          <CircleAlert
            size={15}
          />
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-semibold text-slate-800">
            {label}
          </p>

          <span
            className={`size-1.5 rounded-full ${
              verified
                ? "bg-emerald-500"
                : "bg-slate-300"
            }`}
          />
        </div>

        <p className="mt-1 text-[11px] leading-4 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function EndpointRow({
  label,
  description,
  url,
  copyTarget,
  copied,
  onCopy,
}: {
  label: string;
  description: string;
  url: string;
  copyTarget: Exclude<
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
    <div className="grid gap-3 px-5 py-4 lg:grid-cols-[220px_minmax(0,1fr)_92px] lg:items-center">
      <div className="flex min-w-0 items-start gap-3">
        <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
          <Link2 size={14} />
        </div>

        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-slate-800">
            {label}
          </p>

          <p className="mt-0.5 text-[10px] leading-4 text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <div className="min-w-0 rounded-lg bg-slate-50 px-3 py-2.5">
        <code
          title={url}
          className="block break-all font-mono text-[10px] leading-4 text-slate-600"
        >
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
              copyTarget,
            )
          }
          className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-500"
        >
          {copied ===
          copyTarget ? (
            <Check size={13} />
          ) : (
            <Copy size={13} />
          )}
        </button>

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          title={`Open ${label}`}
          aria-label={`Open ${label}`}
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

export default function WebsiteConnectPage() {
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

  const [
    verification,
    setVerification,
  ] =
    useState<InstallationVerification | null>(
      null,
    );

  const [loading, setLoading] =
    useState(true);

  const [
    verifying,
    setVerifying,
  ] = useState(false);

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
        setVerification(null);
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

        setVerification(
          verificationFromPublication(
            result,
          ),
        );
      } catch (requestError) {
        setError(
          getPublicationError(
            requestError,
            "Unable to load Website Connect settings.",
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

    return () => {
      window.clearTimeout(
        initialLoad,
      );
    };
  }, [loadPublication]);

  const scriptTag =
    useMemo(() => {
      if (!publication) {
        return "";
      }

      return makeConnectScriptTag(
        publication,
      );
    }, [publication]);

  async function copyValue(
    value: string,
    target: Exclude<
      CopyTarget,
      null
    >,
  ): Promise<void> {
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

  async function verifyInstallation(): Promise<void> {
    if (!selectedBusiness) {
      return;
    }

    try {
      setVerifying(true);
      setMessage("");
      setError("");

      const result =
        await verifyWebsiteInstallation(
          selectedBusiness.public_id,
        );

      setVerification(result);

      if (
        result.status ===
        "verified"
      ) {
        setMessage(
          "Website installation verified successfully.",
        );
      } else if (
        result.status ===
        "partial"
      ) {
        setMessage(
          "Website Connect was found, but the installation is only partially complete.",
        );
      } else {
        setMessage(
          "Verification completed. Some installation checks failed.",
        );
      }
    } catch (requestError) {
      setError(
        getPublicationError(
          requestError,
          "Website installation could not be verified.",
        ),
      );
    } finally {
      setVerifying(false);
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

          <p className="mt-3 text-[12px] font-medium text-slate-500">
            Loading Website Connect...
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

        <p className="mt-1 text-[12px] text-slate-500">
          Create or select a
          business before setting up
          Website Connect.
        </p>
      </div>
    );
  }

  if (!publication) {
    return (
      <div className="mx-auto max-w-[900px] rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-[14px] font-semibold text-red-700">
          Website Connect could not
          be loaded.
        </p>

        <p className="mt-1 text-[12px] text-red-600">
          {error ||
            "Please try again."}
        </p>

        <button
          type="button"
          onClick={() =>
            void loadPublication()
          }
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-[11px] font-semibold text-white"
        >
          <RefreshCw size={13} />
          Try again
        </button>
      </div>
    );
  }

  const verified =
    verification?.status ===
    "verified";

  const partial =
    verification?.status ===
    "partial";
  const automaticHosting =
    publication.hosting?.installation_method === "automatic";
  const automaticConnected =
    publication.hosting?.tracking_status === "receiving_activity";
  const statusLabel = automaticHosting
    ? publication.hosting?.tracking_status?.replaceAll("_", " ") ?? "automatic"
    : verified ? "Connected" : partial ? "Partially connected" : "Not verified";

  return (
    <div className="mx-auto max-w-[1500px] pb-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
            Website Connect
          </p>

          <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em] text-slate-900">
            Connect{" "}
            {selectedBusiness.name}
          </h1>

          <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">
            Connect your website to
            publish structured
            business information and
            verify your Vizo
            installation.
          </p>
        </div>

        <div
          className={`inline-flex h-9 w-fit shrink-0 items-center gap-2 rounded-lg px-3 text-[11px] font-semibold ${
            (automaticHosting ? automaticConnected : verified)
              ? "bg-emerald-50 text-emerald-600"
              : (automaticHosting ? publication.hosting?.analytics_available : partial)
                ? "bg-amber-50 text-amber-600"
                : "bg-slate-100 text-slate-500"
          }`}
        >
          {(automaticHosting ? automaticConnected : verified) ? (
            <CheckCircle2
              size={14}
            />
          ) : (
            <CircleAlert size={14} />
          )}

          {statusLabel}
        </div>
      </div>

      {/* ERROR */}
      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
          {error}
        </div>
      ) : null}

      {/* SCRIPT DISABLED */}
      {!publication.script_enabled ? (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <CircleAlert
            className="mt-0.5 shrink-0 text-amber-500"
            size={15}
          />

          <div>
            <p className="text-[12px] font-semibold text-amber-700">
              Website Connect is
              currently disabled
            </p>

            <p className="mt-0.5 text-[11px] leading-4 text-amber-600">
              Enable the Connect
              script in Publication
              settings before using
              it publicly.
            </p>
          </div>
        </div>
      ) : null}

      {/* MAIN CONNECTION WORKSPACE */}
      <section className="mt-5 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-800">
              Website installation
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-500">
              {automaticHosting
                ? "Vizo installs Website Connect on your hosted website automatically."
                : "Install the script, then verify the connection."}
            </p>
          </div>

          <Code2
            size={18}
            className="text-indigo-500"
          />
        </div>

        <div className="grid xl:grid-cols-[minmax(0,1.55fr)_360px]">
          {/* INSTALL SCRIPT */}
          {automaticHosting ? (
            <div className="min-w-0 border-b border-[#edf0f5] p-5 xl:border-b-0 xl:border-r">
              <div className="flex items-start gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold text-slate-900">Automatic installation</h3>
                  <p className="mt-1 text-[11px] leading-4 text-slate-500">Vizo includes the correct Website Connect registration on approved public pages. No code or manual installation is needed.</p>
                </div>
              </div>
              <dl className="mt-5 grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-[11px] sm:grid-cols-2">
                <div><dt className="text-slate-500">Connected website</dt><dd className="mt-1 break-all font-semibold text-slate-800">{publication.hosting?.connected_website ? <a className="text-indigo-600 underline" href={publication.hosting.connected_website} target="_blank" rel="noreferrer">{publication.hosting.connected_website}</a> : "Available after website publication and domain verification"}</dd></div>
                <div><dt className="text-slate-500">Tracking status</dt><dd className="mt-1 font-semibold text-slate-800">{publication.hosting?.tracking_status?.replaceAll("_", " ") ?? "Checking"}</dd></div>
                <div><dt className="text-slate-500">Connection health</dt><dd className="mt-1 font-semibold text-slate-800">{publication.hosting?.connection_health?.replaceAll("_", " ") ?? "Checking"}</dd></div>
                <div><dt className="text-slate-500">Last verified activity</dt><dd className="mt-1 font-semibold text-slate-800">{formatDate(publication.hosting?.last_activity_at ?? null)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Analytics availability</dt><dd className="mt-1 font-semibold text-slate-800">{publication.hosting?.analytics_available ? "Available for public visits" : "Available after tracking is enabled and the website is public"}</dd></div>
              </dl>
              {!publication.hosting?.analytics_available && <p className="mt-3 text-[11px] leading-4 text-amber-700">Tracking only starts on the approved public website. Private previews and the editor do not send Website Connect visits.</p>}
            </div>
          ) : (
          <div className="min-w-0 border-b border-[#edf0f5] p-5 xl:border-b-0 xl:border-r">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500">
                <Code2 size={16} />
              </div>

              <div>
                <h3 className="text-[14px] font-semibold text-slate-900">
                  Install the Vizo
                  script
                </h3>

                <p className="mt-1 text-[11px] leading-4 text-slate-500">
                  Add this code inside
                  your website&apos;s
                  HTML head before the
                  closing{" "}
                  <code className="font-mono text-indigo-500">
                    &lt;/head&gt;
                  </code>{" "}
                  tag.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-950 px-4 py-3.5">
              <code className="block break-all whitespace-pre-wrap font-mono text-[11px] leading-5 text-slate-200">
                {scriptTag}
              </code>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  void copyValue(
                    scriptTag,
                    "script",
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500 px-4 text-[11px] font-semibold text-white transition hover:bg-indigo-600"
              >
                {copied ===
                "script" ? (
                  <Check size={13} />
                ) : (
                  <Copy size={13} />
                )}

                {copied === "script"
                  ? "Copied"
                  : "Copy installation code"}
              </button>

              <span className="hidden text-[10px] text-slate-400 sm:block">
                Unique to this
                business
              </span>
            </div>

            {/* STEPS */}
            <div className="mt-5 grid border-t border-[#edf0f5] pt-4 md:grid-cols-3">
              {[
                {
                  number: "1",
                  title: "Copy",
                  description:
                    "Copy your unique Vizo script.",
                },
                {
                  number: "2",
                  title: "Install",
                  description:
                    "Paste it in your website head.",
                },
                {
                  number: "3",
                  title: "Verify",
                  description:
                    "Return here and run verification.",
                },
              ].map(
                (
                  step,
                  index,
                ) => (
                  <div
                    key={
                      step.number
                    }
                    className={`flex gap-3 py-2 md:px-4 ${
                      index > 0
                        ? "border-t border-[#edf0f5] md:border-l md:border-t-0"
                        : ""
                    }`}
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-600">
                      {
                        step.number
                      }
                    </span>

                    <div>
                      <p className="text-[11px] font-semibold text-slate-700">
                        {step.title}
                      </p>

                      <p className="mt-0.5 text-[10px] leading-4 text-slate-400">
                        {
                          step.description
                        }
                      </p>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
          )}

          {/* CONNECTION DETAILS */}
          <aside className="p-5">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <ServerCog
                  size={16}
                />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  Vizo Site ID
                </p>

                <p className="mt-0.5 break-all text-[12px] font-semibold leading-5 text-slate-900">
                  {
                    publication.site_id
                  }
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void copyValue(
                  publication.site_id,
                  "site",
                )
              }
              className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-500 hover:text-indigo-600"
            >
              {copied === "site" ? (
                <Check size={12} />
              ) : (
                <Copy size={12} />
              )}

              {copied === "site"
                ? "Copied"
                : "Copy site ID"}
            </button>

            <div className="my-4 border-t border-[#edf0f5]" />

            {!automaticHosting && <div>
              <p className="text-[11px] font-medium text-slate-500">
                Last verification
              </p>

              <p className="mt-1 text-[12px] font-semibold text-slate-800">
                {formatDate(
                  verification?.last_verified_at ??
                    null,
                )}
              </p>
            </div>}

            {!automaticHosting && verification?.error ? (
              <div className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-[10px] leading-4 text-red-600">
                {
                  verification.error
                }
              </div>
            ) : null}

            {!automaticHosting && <button
              type="button"
              disabled={verifying}
              onClick={() =>
                void verifyInstallation()
              }
              className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-[12px] font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {verifying ? (
                <LoaderCircle
                  className="animate-spin"
                  size={14}
                />
              ) : (
                <RefreshCw
                  size={14}
                />
              )}

              {verifying
                ? "Checking website..."
                : "Verify installation"}
            </button>}
          </aside>
        </div>

        {/* VERIFICATION CHECKS */}
        {!automaticHosting && <div className="border-t border-[#edf0f5]">
          <div className="border-b border-[#edf0f5] bg-slate-50/50 px-5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Connection checks
            </p>
          </div>

          <div className="grid md:grid-cols-3 md:divide-x md:divide-[#edf0f5]">
            <VerificationItem
              label="Website reachable"
              description="Vizo can connect to your public website."
              verified={
                verification?.website_reachable ??
                false
              }
            />

            <VerificationItem
              label="Connect script"
              description="The Vizo installation script was detected."
              verified={
                verification?.script_verified ??
                false
              }
            />

            <VerificationItem
              label="llms.txt"
              description="Your AI-readable website configuration was found."
              verified={
                verification?.llms_verified ??
                false
              }
            />
          </div>
        </div>}
      </section>

      {/* PUBLIC ENDPOINTS */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        <div className="flex items-center justify-between border-b border-[#edf0f5] px-5 py-3.5">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-800">
              Public business
              endpoints
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-500">
              Machine-readable
              information generated by
              Vizo for discovery,
              search and AI systems.
            </p>
          </div>

          <Globe2
            size={18}
            className="text-indigo-500"
          />
        </div>

        <div className="divide-y divide-[#edf0f5]">
          <EndpointRow
            label="Business profile"
            description="Public machine-readable business information."
            url={
              publication.urls
                .profile
            }
            copyTarget="profile"
            copied={copied}
            onCopy={copyValue}
          />

          <EndpointRow
            label="Schema.org data"
            description="Structured business data for search engines."
            url={
              publication.urls
                .schema
            }
            copyTarget="schema"
            copied={copied}
            onCopy={copyValue}
          />

          <EndpointRow
            label="llms.txt"
            description="AI-friendly business information for language models."
            url={
              publication.urls.llms
            }
            copyTarget="llms"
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

            <div
              className={`grid size-11 place-items-center rounded-full ${
                verified
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-amber-50 text-amber-600"
              }`}
            >
              {verified ? (
                <CheckCircle2
                  size={22}
                />
              ) : (
                <CircleAlert
                  size={22}
                />
              )}
            </div>

            <h2 className="mt-4 text-[18px] font-semibold text-slate-900">
              Verification complete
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
                className="h-9 rounded-lg bg-indigo-500 px-5 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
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
