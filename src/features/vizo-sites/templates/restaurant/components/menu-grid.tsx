"use client";

import { useState } from "react";

import {
  formatPrice,
  type Offering,
} from "../../../content";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { MenuProductCard } from "./menu-product-card";
import { RelatedProducts } from "../designs/related-products";

import { TemplateImage } from
  "../../../components/shared/template-image";

export function MenuGrid({
  content,
  source,
  renderImage,
  prefix,
  searchQuery,
  onSearchChange,
}: ProfessionalTemplateProps & {
  prefix: string;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}) {

  const [localQuery, setLocalQuery] = useState("");

  const query = searchQuery ?? localQuery;

  const setQuery = onSearchChange ?? setLocalQuery;
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<Offering | null>(null);

  const items = content.catalog.offerings.filter(item =>
    item.is_available &&
    content.catalog.allowed_types.includes(item.type)
  );

  const categories = content.catalog.categories.filter(cat =>
    items.some(item => item.category_public_id === cat.public_id)
  );

  const search = query.trim().toLowerCase();

  const filtered = items.filter(item =>
    (category === "all" ||
      item.category_public_id === category) &&
    (!search ||
      [
        item.name,
        item.category_name,
        item.short_description,
        item.description,
      ].filter(Boolean).join(" ").toLowerCase().includes(search))
  );

  return (
    <section
      id={`${prefix}-menu`}
      className="mx-auto max-w-7xl px-5 py-10 @3xl:px-8"
    >
      <div className="mb-7 flex flex-wrap items-end
        justify-between gap-5">

        <div>
          <p className="text-xs font-semibold uppercase
            tracking-[0.18em] text-stone-500">
            Discover our selection
          </p>

          <h2 className="mt-2 font-serif text-3xl
            font-semibold text-stone-900 @3xl:text-4xl">
            Explore our menu & services
          </h2>
        </div>

        <label className="w-full @3xl:max-w-xs">
          <span className="sr-only">Search menu</span>
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search food, drinks..."
            className="w-full rounded-full border
              border-stone-200 bg-white px-5 py-3
              text-sm outline-none
              focus:border-stone-500"
          />
        </label>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">

        {[{ public_id: "all", name: "All items" },
          ...categories].map(cat => (
          <button
            key={cat.public_id}
            type="button"
            aria-pressed={category === cat.public_id}
            onClick={() => {
              setCategory(cat.public_id);
              setSelected(null);
            }}
            className={`rounded-full border px-4 py-2.5
              text-sm font-medium transition
              ${category === cat.public_id
                ? "border-transparent bg-[var(--brand)] text-[var(--brand-ink)]"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {selected && (
        <section
          aria-label="Selected product details"
          className="mb-8 grid gap-6 rounded-2xl
            border border-stone-200 bg-white p-5
            @3xl:grid-cols-2"
        >
          <TemplateImage
            src={source(selected.image_url)}
            alt={selected.name}
            renderImage={renderImage}
            className="aspect-[5/4] rounded-xl"
          />

          <div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="mb-4 text-sm text-stone-500
                underline"
            >
              Close details
            </button>

            <h3 className="font-serif text-3xl font-bold">
              {selected.name}
            </h3>

            <p className="mt-4 leading-relaxed
              text-stone-600">
              {selected.description ||
                selected.short_description}
            </p>

            <p className="mt-5 text-xl font-bold
              text-[var(--brand)]">
              {formatPrice(
                selected,
                content.business.currency,
                content.website.language
              ) || "Contact for price"}
            </p>

            <a
              href={`#${prefix}-contact`}
              className="mt-6 inline-flex rounded-full
                bg-[var(--brand)] px-6 py-3 text-sm
                font-semibold text-[var(--brand-ink)]"
            >
              Contact us
            </a>
          </div>
          <div className="@3xl:col-span-2">
            <RelatedProducts
              item={selected}
              content={content}
              source={source}
              renderImage={renderImage}
              onProduct={id => {
                const next = items.find(item => item.public_id === id);
                if (next) setSelected(next);
              }}
            />
          </div>
        </section>
      )}

      <p aria-live="polite" className="mb-4 text-sm
        text-stone-500">
        {filtered.length} items
      </p>

      {filtered.length ? (
        <div className="grid grid-cols-1 gap-4
          @sm:grid-cols-2 @3xl:grid-cols-3
          @5xl:grid-cols-4">

          {filtered.map(item => (
            <MenuProductCard
              key={item.public_id}
              item={item}
              content={content}
              source={source}
              renderImage={renderImage}
              onSelect={() => setSelected(item)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border
          border-dashed border-stone-300
          p-12 text-center text-stone-500">
          No matching items found.
        </div>
      )}
    </section>
  );
}
