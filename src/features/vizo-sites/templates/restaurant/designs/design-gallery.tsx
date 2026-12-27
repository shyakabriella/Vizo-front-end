"use client";

import { useEffect, useState } from "react";

import {
  defaultCustomization,
  customizationSchema,
  type Customization,
} from "../../../customization-contract";

import { ProfessionalEditor } from "./professional-editor";

import { siteApi, errorMessage } from "../../../api";

import type {
  CompositionResult,
  CompositionOption,
  SelectedComposition,
} from "../../../composition-contract";

import { applyComposition } from "./apply-composition";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { TemplateImage } from
  "../../../components/shared/template-image";

import { RestaurantDesignView } from
  "./restaurant-design";

import {
  restaurantDesigns,
  type RestaurantDesignKey,
} from "./registry";

export function RestaurantDesignGallery(
  props: ProfessionalTemplateProps
) {
  const [selected, setSelected] =
    useState<RestaurantDesignKey>("cafe-modern");

  const [showGallery, setShowGallery] = useState(true);

  const [editing, setEditing] = useState(false);

  const [device, setDevice] =
    useState<"desktop" | "tablet" | "mobile">("desktop");

  const [customDraft, setCustomDraft] =
    useState<Customization | null>(null);

  const [optionDraft, setOptionDraft] =
    useState<CompositionOption | null>(null);

  const businessId = props.content.business.public_id;
  const websiteId = props.content.website.public_id;

  const [workspace, setWorkspace] =
    useState<SelectedComposition | null>(null);

  const [storageLoading, setStorageLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [storageError, setStorageError] = useState("");

  const [storageNotice, setStorageNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    siteApi.selectedComposition(
      businessId,
      controller.signal
    ).then(value => {
      if (controller.signal.aborted) return;

      if (
        value.business_public_id !== businessId ||
        value.website_public_id !== websiteId
      ) {
        throw new Error("Unexpected website identity");
      }

      setWorkspace(value);

      if (value.saved) {
        setSelected(value.saved.option.design_id);
      }
    }).catch(error => {
      if (!controller.signal.aborted) {
        setStorageError(errorMessage(error));
      }
    }).finally(() => {
      if (!controller.signal.aborted) {
        setStorageLoading(false);
      }
    });

    return () => controller.abort();
  }, [businessId, websiteId]);

  const [generation, setGeneration] =
    useState<CompositionResult | null>(null);

  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");

  const canGenerate =
    props.content.preview === true &&
    props.content.website.status === "draft" &&
    workspace?.can_edit === true &&
    !storageLoading &&
    !saving;

  async function generateWebsites() {
    if (generating || !canGenerate) return;

    if (
      (customDraft || optionDraft) &&
      !window.confirm("Discard unsaved customization and generate new designs?")
    ) return;

    setGenerating(true);
    setGenerationError("");

    try {
      const result = await siteApi.generateComposition(
        props.content.business.public_id
      );

      if (
        result.business_public_id !==
          props.content.business.public_id ||
        result.website_public_id !==
          props.content.website.public_id
      ) {
        throw new Error("Unexpected website identity");
      }

      setCustomDraft(null);
      setOptionDraft(null);
      setGeneration(result);
      setSelected(result.options[0].design_id);
      setShowGallery(true);
    } catch (error) {
      setGenerationError(errorMessage(error));
    } finally {
      setGenerating(false);
    }
  }

  const baseDesign = restaurantDesigns.find(
    item => item.id === selected
  ) ?? restaurantDesigns[0];

  const generatedOption = generation?.options.find(
    item => item.design_id === selected
  );

  const savedOption = workspace?.saved?.option;

  const restoredOption =
    savedOption?.design_id === selected
      ? savedOption
      : undefined;

  const composition = generatedOption ?? restoredOption;

  const defaultHero =
    workspace?.allowed_heroes.includes(baseDesign.hero as
      CompositionOption["hero_id"])
      ? baseDesign.hero as CompositionOption["hero_id"]
      : "centered-creative";

  const baseOption: CompositionOption = {
    design_id: selected,
    hero_id: composition?.hero_id ?? defaultHero,
    featured_offering_ids:
      composition?.featured_offering_ids ?? [],
  };

  const selectedOption =
    optionDraft?.design_id === selected
      ? optionDraft
      : baseOption;

  const savedCustomization =
    workspace?.saved?.customization ??
    defaultCustomization;

  const customization =
    customDraft ??
    (
      !generation && savedOption?.design_id === selected
        ? savedCustomization
        : defaultCustomization
    );

  const isSaved = Boolean(
    savedOption &&
    JSON.stringify(savedOption) ===
      JSON.stringify(selectedOption) &&
    JSON.stringify(savedCustomization) ===
      JSON.stringify(customization)
  );

  const canEdit =
    workspace?.can_edit === true &&
    !storageLoading &&
    !saving &&
    !generating;

  const hasUnsavedEdits = Boolean(
    !isSaved && (customDraft || optionDraft)
  );

  useEffect(() => {
    if (!hasUnsavedEdits) return;

    function protect(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", protect);

    return () =>
      window.removeEventListener("beforeunload", protect);
  }, [hasUnsavedEdits]);

  async function saveWebsite() {
    if (
      !workspace?.can_edit ||
      saving ||
      generating ||
      isSaved
    ) return;

    const checked = customizationSchema.safeParse(customization);

    if (!checked.success) {
      setStorageError("Please check your customization fields.");
      return;
    }

    setSaving(true);
    setStorageError("");
    setStorageNotice("");

    try {
      const value = await siteApi.saveComposition(
        businessId,
        workspace.revision,
        selectedOption,
        checked.data
      );

      if (
        value.business_public_id !== businessId ||
        value.website_public_id !== websiteId
      ) {
        throw new Error("Unexpected website identity");
      }

      setWorkspace(value);
      setCustomDraft(null);
      setOptionDraft(null);
      setGeneration(null);

      setStorageNotice(
        "Website customization saved successfully."
      );
    } catch (error) {
      setStorageError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const personalized =
    applyComposition(props, selectedOption, customization);

  const design = personalized?.design ?? baseDesign;

  const displayProps = personalized?.props ?? props;

  const visibleDesigns = generation
    ? generation.options.flatMap(option => {
        const entry = restaurantDesigns.find(
          item => item.id === option.design_id
        );

        return entry ? [entry] : [];
      })
    : restaurantDesigns;

  const photos = [...new Set([
    props.source(props.content.hero_media?.primary),
    props.source(props.content.branding.cover_image),
    ...props.content.gallery.map(
      item => props.source(item.url)
    ),
    ...props.content.catalog.offerings
      .filter(item =>
        item.is_available &&
        props.content.catalog.allowed_types.includes(item.type)
      )
      .map(item => props.source(item.image_url)),
  ].filter((value): value is string =>
    Boolean(value)
  ))];

  return (
    <div className="min-w-0 @container">

      <section className="border-b border-slate-200
        bg-white p-5 text-slate-900">

        <div className="flex flex-wrap
          items-center justify-between gap-3">

          <div>
            <p className="text-xs font-semibold
              uppercase tracking-widest
              text-indigo-600">
              Vizo Sites 2.0
            </p>

            <h2 className="mt-2 text-xl
              font-semibold">
              Choose your website design
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {generation
                ? "Three personalized website options."
                : "Six professional designs using your business information."}
            </p>
          </div>

          <button
            type="button"
            aria-expanded={showGallery}
            onClick={() => setShowGallery(!showGallery)}
            className="rounded-lg border
              border-slate-200 px-4 py-2
              text-sm font-medium"
          >
            {showGallery
              ? "Hide designs"
              : "Show designs"}
          </button>

        </div>

        <div className="mt-4 rounded-xl border
          border-slate-200 bg-slate-50 p-4">

          {storageLoading ? (
            <p role="status" className="text-sm">
              Loading your saved website...
            </p>
          ) : (
            <div className="flex flex-wrap
              items-center justify-between gap-3">

              <div>
                <p className="text-sm font-semibold">
                  {workspace?.saved
                    ? "You have a saved website design"
                    : "Choose and save your website"}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  {isSaved
                    ? "This design is saved."
                    : "Your current preview is not saved."}
                </p>
              </div>

              {workspace?.can_edit && (
                <button
                  type="button"
                  onClick={() => void saveWebsite()}
                  disabled={saving || generating || isSaved}
                  className="rounded-lg bg-indigo-700
                    px-5 py-2.5 text-sm font-semibold
                    text-white hover:bg-indigo-800
                    disabled:opacity-50"
                >
                  {saving
                    ? "Saving website..."
                    : isSaved
                      ? "Website saved"
                      : "Save website"}
                </button>
              )}

            </div>
          )}

          {storageError && (
            <p role="alert"
              className="mt-2 text-sm text-red-700">
              {storageError}
            </p>
          )}

          {storageNotice && (
            <p role="status"
              className="mt-2 text-sm text-green-700">
              {storageNotice}
            </p>
          )}

          {workspace?.warnings.map(warning => (
            <p key={warning}
              className="mt-2 text-sm text-amber-800">
              {warning}
            </p>
          ))}

          <p className="mt-2 text-xs text-slate-500">
            Saving does not publish your website.
          </p>
        </div>

        {canGenerate && (
          <div className="mt-5 rounded-2xl
            border border-indigo-200 bg-indigo-50 p-5">

            <h3 className="font-semibold text-indigo-950">
              Create your website with AI
            </h3>

            <p className="mt-2 text-sm text-indigo-900">
              Generate three website designs using
              your business name and available offerings.
              This sends selected business information
              to the AI provider.
            </p>

            <div className="mt-4 flex flex-wrap gap-3">

              <button
                type="button"
                disabled={generating}
                onClick={() => void generateWebsites()}
                className="rounded-xl bg-indigo-700
                  px-5 py-3 text-sm font-semibold
                  text-white hover:bg-indigo-800
                  disabled:opacity-50"
              >
                {generating
                  ? "Generating websites..."
                  : generation
                    ? "Generate new websites"
                    : "Generate websites with AI"}
              </button>

              {generation && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => {
                    if (
                      hasUnsavedEdits &&
                      !window.confirm("Discard unsaved customization?")
                    ) return;

                    setCustomDraft(null);
                    setOptionDraft(null);
                    setGeneration(null);
                    setSelected(
                      workspace?.saved?.option.design_id
                        ?? "cafe-modern"
                    );
                  }}
                  className="rounded-xl border
                    border-indigo-300 bg-white
                    px-5 py-3 text-sm font-semibold"
                >
                  Show all six designs
                </button>
              )}

            </div>

            {generationError && (
              <p role="alert"
                className="mt-3 text-sm text-red-700">
                {generationError}
              </p>
            )}

            {generation && (
              <p role="status"
                className="mt-3 text-sm text-indigo-900">
                {generation.source === "ai"
                  ? "AI-generated website compositions are ready."
                  : "AI is unavailable. Recommended designs were generated using local rules."}
              </p>
            )}

          </div>
        )}

        {showGallery && (
          <div className="mt-6 grid grid-cols-2
            gap-3 @3xl:grid-cols-3
            @5xl:grid-cols-6">

            {visibleDesigns.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected === item.id}
                disabled={storageLoading || saving || generating}
                onClick={() => {
                  if (item.id !== selected) {
                    if (
                      hasUnsavedEdits &&
                      !window.confirm("Discard unsaved customization?")
                    ) return;

                    setCustomDraft(null);
                    setOptionDraft(null);
                  }

                  setSelected(item.id);
                  setStorageNotice("");
                }}
                className={`overflow-hidden rounded-xl
                  border-2 text-left transition
                  ${
                    selected === item.id
                      ? "border-indigo-600"
                      : "border-slate-200 hover:border-slate-400"
                  }`}>

                <div
                  className="overflow-hidden"
                  style={{
                    background: item.background,
                    color: item.foreground,
                  }}
                >

                  <div className="flex items-center
                    justify-between px-2 py-2">
                    <span className="max-w-[70%]
                      truncate text-[9px] font-bold">
                      {props.content.business.name}
                    </span>
                    <span className="text-[8px]">
                      Menu
                    </span>
                  </div>

                  <TemplateImage
                    src={photos.length
                      ? photos[index % photos.length]
                      : null}
                    alt={props.content.business.name}
                    renderImage={props.renderImage}
                    className="aspect-[16/10]"
                  />

                  <div className="px-2 py-3">
                    <div
                      className="mb-2 h-2 w-3/4 rounded"
                      style={{
                        background: item.primary,
                      }}
                    />

                    <div className="grid grid-cols-3
                      gap-1">

                      {[0, 1, 2].map(i => (
                        <div
                          key={i}
                          className="h-8 rounded"
                          style={{
                            background: item.border,
                          }}
                        />
                      ))}

                    </div>
                  </div>

                </div>

                <div className="bg-white p-3">

                  <span className="block text-sm
                    font-semibold">
                    {item.name}
                  </span>

                  <span className="mt-1 block text-xs
                    leading-relaxed text-slate-500">
                    {item.description}
                  </span>

                  <span className={`mt-3 block text-xs
                    font-semibold ${
                      selected === item.id
                        ? "text-indigo-700"
                        : "text-slate-600"
                    }`}>
                    {selected === item.id
                      ? "Selected"
                      : workspace?.saved?.option.design_id === item.id
                        ? "Saved design"
                        : "Preview design"}
                  </span>

                </div>

              </button>
            ))}

          </div>
        )}

        <div className="mt-5 flex flex-wrap
          items-center justify-between gap-3
          rounded-lg bg-indigo-50 p-3">

          <span className="text-sm text-indigo-900">
            Previewing: <strong>{design.name}</strong>
          </span>

          <span className="text-xs text-indigo-700">
            Private preview — not yet published
          </span>

        </div>

      </section>

      <div className="border-b border-slate-200
        bg-white p-4 text-slate-900">

        <div className="flex flex-wrap
          items-center justify-between gap-3">

          <div className="flex flex-wrap gap-2">

            {workspace?.can_edit && (
              <button
                type="button"
                aria-expanded={editing}
                onClick={() => {
                  setEditing(!editing);
                  if (!editing) setShowGallery(false);
                }}
                className="rounded-lg bg-indigo-700
                  px-4 py-2 text-sm font-semibold text-white"
              >
                {editing ? "Close editor" : "Customize website"}
              </button>
            )}

            {workspace?.can_edit && (
              <button
                type="button"
                disabled={!canEdit || isSaved}
                onClick={() => void saveWebsite()}
                className="rounded-lg border border-slate-300
                  px-4 py-2 text-sm font-semibold disabled:opacity-50"
              >
                {saving ? "Saving..." : isSaved ? "Saved" : "Save changes"}
              </button>
            )}

          </div>

          <div className="flex flex-wrap gap-1">

            {(["desktop", "tablet", "mobile"] as const).map(item => (
              <button
                key={item}
                type="button"
                aria-pressed={device === item}
                onClick={() => setDevice(item)}
                className={`rounded-lg px-3 py-2
                  text-xs font-semibold capitalize ${
                    device === item
                      ? "bg-indigo-100 text-indigo-900"
                      : "bg-slate-100"
                  }`}
              >
                {item}
              </button>
            ))}

          </div>

        </div>

        {!isSaved && (
          <p className="mt-2 text-xs text-slate-500">
            Your current design contains unsaved changes.
          </p>
        )}

        {storageError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {storageError}
          </p>
        )}

        {storageNotice && (
          <p role="status" className="mt-2 text-sm text-green-700">
            {storageNotice}
          </p>
        )}

      </div>

      <div className={`grid min-w-0 gap-3 bg-slate-100 p-3 ${
        editing
          ? "@5xl:grid-cols-[300px_minmax(0,1fr)]"
          : ""
      }`}>

        {editing && workspace?.can_edit && (
          <ProfessionalEditor
            value={customization}
            option={selectedOption}
            design={design}
            website={props}
            allowedHeroes={workspace.allowed_heroes}
            allowedOfferingIds={workspace.allowed_offering_ids}
            disabled={!canEdit}
            onChange={value => {
              setCustomDraft(value);
              setStorageNotice("");
            }}
            onOption={value => {
              setOptionDraft(value);
              setStorageNotice("");
            }}
          />
        )}

        <div className="min-w-0 overflow-auto">

          <div
            className="mx-auto w-full overflow-hidden
              rounded-xl border border-slate-200 bg-white"
            style={{
              maxWidth: device === "mobile"
                ? 390
                : device === "tablet"
                  ? 768
                  : undefined,
            }}
          >
            <RestaurantDesignView previewOrdering
              key={`${design.id}-${design.hero}`}
              {...displayProps}
              design={design}
            />
          </div>

        </div>

      </div>

    </div>
  );
}
