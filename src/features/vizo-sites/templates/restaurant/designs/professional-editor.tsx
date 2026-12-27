"use client";

import { useState } from "react";

import {
  defaultProductLayout,
  type ProductLayout,
} from "../../../product-layout";

import {
  defaultCustomization,
  professionalSections,
  sectionOrders,
  type Customization,
  type ProfessionalSection,
} from "../../../customization-contract";

import type {
  CompositionOption,
} from "../../../composition-contract";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import type { RestaurantDesign } from "./registry";

import { TemplateImage } from
  "../../../components/shared/template-image";

type Props = {
  value: Customization;
  option: CompositionOption;
  design: RestaurantDesign;
  website: ProfessionalTemplateProps;

  allowedHeroes: CompositionOption["hero_id"][];
  allowedOfferingIds?: string[];

  disabled: boolean;

  onChange: (value: Customization) => void;
  onOption: (option: CompositionOption) => void;
};

const field =
  "w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm";

const action =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-40";

const labels: Record<ProfessionalSection, string> = {
  menu: "Menu",
  about: "About us",
  services: "Services",
  gallery: "Gallery",
  faq: "Frequently asked questions",
};

export function ProfessionalEditor({
  value,
  option,
  design,
  website,
  allowedHeroes,
  allowedOfferingIds,
  disabled,
  onChange,
  onOption,
}: Props) {
  const [tab, setTab] = useState("Content");

  const update = (patch: Partial<Customization>) =>
    onChange({ ...value, ...patch });

  const layout =
    value.product_layout ?? defaultProductLayout;

  const updateLayout = (
    patch: Partial<ProductLayout>
  ) => update({
    product_layout: {
      ...layout,
      ...patch,
    },
  });

  const order =
    value.sections ??
    sectionOrders[design.id] ??
    [...professionalSections];

  const images = Object.entries(
    website.content.media_assets ?? {}
  ).flatMap(([url, id]) => {
    const src = website.source(url);

    return src ? [{ id, src }] : [];
  }).filter((image, index, list) =>
    list.findIndex(item => item.id === image.id) === index
  );

  const offerings = website.content.catalog.offerings
    .filter(item =>
      item.is_available &&
      website.content.catalog.allowed_types.includes(item.type) &&
      (
        !allowedOfferingIds ||
        allowedOfferingIds.includes(item.public_id)
      )
    );

  function move(section: ProfessionalSection, direction: number) {
    const index = order.indexOf(section);
    const target = index + direction;

    if (index < 0 || target < 0 || target >= order.length) return;

    const next = [...order];

    [next[index], next[target]] =
      [next[target], next[index]];

    update({ sections: next });
  }

  return (
    <aside className="min-w-0 rounded-xl border
      border-slate-200 bg-white p-4 text-slate-900">

      <div className="flex flex-wrap items-center
        justify-between gap-2">

        <div>
          <h2 className="font-semibold">
            Customize website
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Changes appear immediately in the preview.
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          className={action}
          onClick={() => onChange({ ...defaultCustomization })}
        >
          Reset styling
        </button>

      </div>

      <div className="mt-4 flex flex-wrap gap-1">

        {[
          "Content",
          "Colors",
          "Images",
          "Sections",
          "Featured items",
          "Product layout",
        ].map(item => (
          <button
            key={item}
            type="button"
            aria-pressed={tab === item}
            className={`rounded-lg px-3 py-2 text-xs
              font-semibold ${
              tab === item
                ? "bg-indigo-100 text-indigo-900"
                : "bg-slate-100 text-slate-600"
            }`}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}

      </div>

      <fieldset disabled={disabled}
        className="mt-5 min-w-0 space-y-4">

        {tab === "Content" && (
          <>
            <label className="block space-y-2 text-sm">
              <span className="font-medium">Hero heading</span>

              <input
                className={field}
                maxLength={100}
                value={value.heading}
                placeholder={website.content.business.name}
                onChange={event =>
                  update({ heading: event.target.value })
                }
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span className="font-medium">Hero description</span>

              <textarea
                className={field}
                rows={3}
                maxLength={280}
                value={value.description}
                placeholder="Use existing business description"
                onChange={event =>
                  update({ description: event.target.value })
                }
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span className="font-medium">About us</span>

              <textarea
                className={field}
                rows={6}
                maxLength={2000}
                value={value.about}
                placeholder={website.content.business.description ?? ""}
                onChange={event =>
                  update({ about: event.target.value })
                }
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span className="font-medium">Hero layout</span>

              <select
                className={field}
                value={option.hero_id}
                onChange={event =>
                  onOption({
                    ...option,
                    hero_id: event.target.value as
                      CompositionOption["hero_id"],
                  })
                }
              >
                {allowedHeroes.map(hero => (
                  <option key={hero} value={hero}>
                    {hero.replaceAll("-", " ")}
                  </option>
                ))}
              </select>
            </label>

            <p className="text-xs text-slate-500">
              Product-focused layouts may use product names
              instead of the main hero heading.
            </p>
          </>
        )}

        {tab === "Colors" && (
          <>
            {([
              ["primary", "Brand color"],
              ["background", "Background color"],
              ["foreground", "Text color"],
            ] as const).map(([key, label]) => (
              <label key={key}
                className="flex items-center
                  justify-between gap-3 text-sm">

                <span>{label}</span>

                <input
                  type="color"
                  className="h-10 w-16 rounded border"
                  value={value[key] ?? design[key]}
                  onChange={event => {
                    if (key === "primary") {
                      update({
                        primary: event.target.value.toUpperCase(),
                      });
                    } else {
                      update({
                        background:
                          value.background ?? design.background,

                        foreground:
                          value.foreground ?? design.foreground,

                        [key]: event.target.value.toUpperCase(),
                      });
                    }
                  }}
                />

              </label>
            ))}

            <button
              type="button"
              className={action}
              onClick={() => update({
                primary: null,
                background: null,
                foreground: null,
              })}
            >
              Restore original colors
            </button>

            <p className="text-xs text-slate-500">
              Text and background must have sufficient
              contrast for readability.
            </p>
          </>
        )}

        {tab === "Images" && (
          <>
            <p className="text-sm font-medium">
              Select hero photograph
            </p>

            <button
              type="button"
              className={action}
              onClick={() => update({ hero_image_id: null })}
            >
              Automatic image selection
            </button>

            {images.length ? (
              <div className="grid max-h-96 grid-cols-2
                gap-2 overflow-y-auto">

                {images.map(image => (
                  <button
                    type="button"
                    key={image.id}
                    aria-pressed={value.hero_image_id === image.id}
                    onClick={() =>
                      update({ hero_image_id: image.id })
                    }
                    className={`overflow-hidden rounded-lg
                      border-2 ${
                        value.hero_image_id === image.id
                          ? "border-indigo-600"
                          : "border-slate-200"
                      }`}
                  >
                    <TemplateImage
                      src={image.src}
                      alt="Business photograph"
                      renderImage={website.renderImage}
                      className="aspect-[4/3]"
                    />
                  </button>
                ))}

              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No eligible images available.
              </p>
            )}

            <p className="text-xs text-slate-500">
              Product-focused layouts may prioritize
              product photographs.
            </p>
          </>
        )}

        {tab === "Sections" && (
          <>
            <p className="text-sm text-slate-600">
              Rearrange sections or hide optional sections.
              The menu remains required.
            </p>

            {order.map((section, index) => (
              <div
                key={section}
                className="flex flex-wrap items-center
                  gap-2 rounded-lg border border-slate-200 p-2"
              >
                <span className="flex-1 text-sm">
                  {labels[section]}
                </span>

                <button
                  type="button"
                  className={action}
                  disabled={index === 0}
                  aria-label={`Move ${labels[section]} up`}
                  onClick={() => move(section, -1)}
                >
                  ↑
                </button>

                <button
                  type="button"
                  className={action}
                  disabled={index === order.length - 1}
                  aria-label={`Move ${labels[section]} down`}
                  onClick={() => move(section, 1)}
                >
                  ↓
                </button>

                {section !== "menu" && (
                  <button
                    type="button"
                    className={action}
                    onClick={() =>
                      update({
                        sections: order.filter(item => item !== section),
                      })
                    }
                  >
                    Hide
                  </button>
                )}

              </div>
            ))}

            {professionalSections.filter(
              section => !order.includes(section)
            ).map(section => (
              <button
                key={section}
                type="button"
                className={action}
                onClick={() =>
                  update({ sections: [...order, section] })
                }
              >
                + {labels[section]}
              </button>
            ))}

            <button
              type="button"
              className={action}
              onClick={() => update({ sections: null })}
            >
              Restore original section order
            </button>
          </>
        )}

        {tab === "Product layout" && (
          <>
            <div>
              <h3 className="text-sm font-semibold">
                Products per row
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Choose the maximum number of products
                displayed in each row.
              </p>
            </div>

            {([
              ["desktop", "Desktop", 6],
              ["tablet", "Tablet", 4],
              ["mobile", "Mobile", 2],
              ["services", "Service cards", 6],
            ] as const).map(([key, label, limit]) => (
              <div key={key} className="space-y-2">

                <p className="text-sm font-medium">
                  {label}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    { length: limit },
                    (_, index) => index + 1
                  ).map(number => (
                    <button
                      key={number}
                      type="button"
                      aria-label={`${label}: ${number} columns`}
                      aria-pressed={layout[key] === number}
                      onClick={() =>
                        updateLayout({ [key]: number })
                      }
                      className={`min-w-9 rounded-lg border
                        px-3 py-2 text-sm font-medium ${
                        layout[key] === number
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      {number}
                    </button>
                  ))}
                </div>

              </div>
            ))}

            <p className="text-xs text-slate-500">
              Columns automatically reduce when the
              available preview width is too narrow.
            </p>

            <label className="block space-y-2 text-sm">

              <span className="font-medium">
                Product image ratio
              </span>

              <select
                className={field}
                value={layout.image_ratio}
                onChange={event =>
                  updateLayout({
                    image_ratio: event.target.value as
                      ProductLayout["image_ratio"],
                  })
                }
              >
                <option value="1:1">Square (1:1)</option>
                <option value="4:3">Standard (4:3)</option>
                <option value="16:9">Landscape (16:9)</option>
              </select>

            </label>

            <label className="block space-y-2 text-sm">

              <span className="font-medium">
                Description lines
              </span>

              <select
                className={field}
                value={layout.description_lines}
                onChange={event =>
                  updateLayout({
                    description_lines: Number(
                      event.target.value
                    ),
                  })
                }
              >
                <option value={0}>Hidden</option>
                <option value={1}>1 line</option>
                <option value={2}>2 lines</option>
                <option value={3}>3 lines</option>
              </select>

            </label>

            <label className="block space-y-2 text-sm">

              <span className="font-medium">
                Category navigation
              </span>

              <select
                className={field}
                value={layout.navigation}
                onChange={event =>
                  updateLayout({
                    navigation: event.target.value as
                      ProductLayout["navigation"],
                  })
                }
              >
                <option value="sidebar">Sidebar</option>
                <option value="horizontal">Horizontal</option>
              </select>

            </label>

            <label className="block space-y-2 text-sm">

              <span className="font-medium">
                Card spacing
              </span>

              <select
                className={field}
                value={layout.spacing}
                onChange={event =>
                  updateLayout({
                    spacing: event.target.value as
                      ProductLayout["spacing"],
                  })
                }
              >
                <option value="compact">Compact</option>
                <option value="normal">Normal</option>
                <option value="spacious">Spacious</option>
              </select>

            </label>

            <label className="flex items-center
              gap-3 rounded-lg border
              border-slate-200 p-3 text-sm">

              <input
                type="checkbox"
                checked={layout.show_prices}
                onChange={event =>
                  updateLayout({
                    show_prices: event.target.checked,
                  })
                }
              />

              Display menu prices

            </label>

            <button
              type="button"
              className={action}
              onClick={() =>
                update({
                  product_layout: {
                    ...defaultProductLayout,
                  },
                })
              }
            >
              Apply recommended layout
            </button>

            <button
              type="button"
              className={action}
              onClick={() => {
                const next = { ...value };
                delete next.product_layout;
                onChange(next);
              }}
            >
              Restore template layout
            </button>
          </>
        )}

        {tab === "Featured items" && (
          <>
            <p className="text-sm text-slate-600">
              Highlight up to six eligible offerings.
              Other menu items remain available.
            </p>

            <div className="max-h-96 space-y-2 overflow-y-auto">

              {offerings.map(item => {
                const checked =
                  option.featured_offering_ids.includes(item.public_id);

                return (
                  <label key={item.public_id}
                    className="flex items-center gap-3
                      rounded-lg border border-slate-200 p-3 text-sm">

                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={
                        !checked &&
                        option.featured_offering_ids.length >= 6
                      }
                      onChange={() =>
                        onOption({
                          ...option,

                          featured_offering_ids: checked
                            ? option.featured_offering_ids.filter(
                                id => id !== item.public_id
                              )
                            : [
                                ...option.featured_offering_ids,
                                item.public_id,
                              ],
                        })
                      }
                    />

                    {item.name}

                  </label>
                );
              })}

            </div>

            <p className="text-xs text-slate-500">
              {option.featured_offering_ids.length}/6 selected
            </p>

            <button
              type="button"
              className={action}
              onClick={() => onOption({
                ...option,
                featured_offering_ids: [],
              })}
            >
              Clear featured items
            </button>
          </>
        )}

      </fieldset>

    </aside>
  );
}
