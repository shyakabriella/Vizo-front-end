"use client";

import { AddRestaurantProduct, useRestaurantCart } from "@/features/commerce/restaurant-cart-ui";

import { useState, type ReactNode } from "react";

import {
  responsiveGridClass,
  productGridStyle,
  productImageClass,
  productDescriptionClass,
} from "../../../product-layout";

import {
  offeringsFor,
  formatPrice,
} from "../../../content";

import type { Offering } from "../../../content";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { TemplateImage } from
  "../../../components/shared/template-image";

import type { RestaurantDesign } from "./registry";
import { RelatedProducts } from "./related-products";

type Props = ProfessionalTemplateProps & {
  design: RestaurantDesign;
  prefix: string;
  productHref?: (id: string) => string | undefined;
  onProduct?: (id: string) => void;
};

export function DesignCatalog(props: Props) {
  const cart = useRestaurantCart();
  const {
    content,
    source,
    renderImage,
    prefix,
    design,
  } = props;

  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] =
    useState<string | null>(null);

  const items = offeringsFor(content, "menu");

  const categories = content.catalog.categories
    .filter(cat =>
      items.some(item =>
        item.category_public_id === cat.public_id
      )
    );

  const filtered = items.filter(item => {
    const matchesCategory =
      category === "all" ||
      item.category_public_id === category;

    const matchesSearch = [
      item.name,
      item.category_name,
      item.description,
      item.short_description,
    ].filter(Boolean).join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const detail = items.find(
    item => item.public_id === selected
  );

  const isExpress = design.id === "food-express";
  const isElegant = design.id === "elegant-dining";
  const isMinimal = design.id === "minimal-cafe";
  const isUrban = design.id === "urban-cafe";

  const layout =
    content.professional_customization?.product_layout;

  const useSidebar = layout
    ? layout.navigation === "sidebar"
    : isExpress;

  const elegantCards = isElegant && !layout;
  const minimalCards = isMinimal && !layout;

  function price(item: Offering) {
    return formatPrice(
      item,
      content.business.currency,
      content.website.language
    ) || "Contact for price";
  }

  function categoryButtons() {
    return [
      { public_id: "all", name: "All items" },
      ...categories,
    ].map(cat => (
      <button
        key={cat.public_id}
        type="button"
        aria-pressed={category === cat.public_id}
        onClick={() => {
          setCategory(cat.public_id);
          setSelected(null);
        }}
        className={`rounded-xl px-4 py-3
          text-left text-sm font-medium
          transition ${
          category === cat.public_id
            ? "bg-[var(--brand)] text-[var(--brand-ink)]"
            : "bg-[var(--site-surface)] hover:opacity-70"
        }`}
      >
        {cat.name}
      </button>
    ));
  }

  function openItem(id: string) {
    if (props.onProduct) {
      props.onProduct(id);
      return;
    }

    setSelected(id);

    requestAnimationFrame(() => {
      document.getElementById(
        `${prefix}-product-details`
      )?.scrollIntoView({
        behavior: "auto",
        block: "nearest",
      });
    });
  }

  function productLink(
    item: Offering,
    children: ReactNode,
    className: string,
  ) {
    const href = props.productHref?.(item.public_id);

    return href ? (
      <a href={href} className={className}
        aria-label={`View ${item.name}`}>
        {children}
      </a>
    ) : (
      <button type="button" className={className}
        aria-label={`View ${item.name}`}
        onClick={() => openItem(item.public_id)}>
        {children}
      </button>
    );
  }

  function renderCard(item: Offering) {
    const image = source(item.image_url);

    return (
      <article
        key={item.public_id}
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 320px" }}
        className={`group min-w-0
          overflow-hidden ${
          elegantCards
            ? "border-b border-[var(--site-border)]"
            : minimalCards
              ? "border-b border-[var(--site-border)]"
              : "rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]"
        }`}
      >
        <div className={
          elegantCards
            ? "flex flex-row items-center gap-4 py-5"
            : minimalCards
              ? "flex min-w-0 items-center gap-3 py-4"
              : "flex h-full flex-col"
        }>
          {image && productLink(item,
            <TemplateImage
              src={image}
              alt={item.name}
              renderImage={renderImage}
              className={`shrink-0 ${
                layout ? `${productImageClass(layout)} w-full` : elegantCards
                  ? "size-20 rounded-full @3xl:size-28"
                  : minimalCards
                    ? "size-20 rounded-lg @3xl:size-24"
                    : isUrban
                      ? "aspect-[4/3] rounded-t-2xl"
                      : "aspect-[4/3] rounded-t-2xl"
              } [&_img]:transition-transform
                [&_img]:duration-500
                motion-safe:group-hover:[&_img]:scale-105`}
            />,
            `block min-w-0 shrink-0 overflow-hidden cursor-pointer
              focus-visible:outline focus-visible:outline-2
              focus-visible:outline-offset-2
              ${elegantCards || minimalCards ? "" : "w-full"}`
          )}

          <div className={`flex min-w-0 flex-1
            flex-col ${
              elegantCards || minimalCards
                ? "py-2"
                : layout?.spacing === "compact" ? "p-3" : "p-4"
            }`}>

            {item.category_name && (
              <span className="text-[11px]
                uppercase tracking-wider
                text-[var(--site-muted)]">
                {item.category_name}
              </span>
            )}

            <h3 className={`mt-2 break-words
              font-semibold ${
                elegantCards
                  ? "font-serif text-xl"
                  : "text-base"
              }`}>
              {productLink(
                item,
                item.name,
                "text-left hover:underline underline-offset-4 cursor-pointer"
              )}
            </h3>

            {(item.short_description ||
              item.description) && (
              <p className={`mt-2 break-words
                text-sm leading-relaxed
                text-[var(--site-muted)] ${
                  layout
                    ? productDescriptionClass(layout)
                    : "line-clamp-2"
                }`}>
                {item.short_description ||
                  item.description}
              </p>
            )}

            <div className="mt-auto flex flex-wrap
              items-center justify-between
              gap-2 pt-4">

              {layout?.show_prices !== false && (
                <strong className="break-words text-sm">
                  {price(item)}
                </strong>
              )}

              {productLink(
                item,
                "View details",
                "rounded-full border border-[var(--site-border)] px-3 py-2 text-xs font-semibold hover:opacity-60"
              )}

            </div>
            {cart?.catalog.items.filter((product) => product.public_id === item.public_id).map((product) =>
              product.variants.length === 1 && product.modifiers.length === 0
                ? <div key={product.public_id} className="mt-2"><AddRestaurantProduct product={product} /></div>
                : props.productHref?.(item.public_id)
                  ? <a key={product.public_id} href={props.productHref(item.public_id)} className="mt-2 min-h-11 text-sm font-semibold underline">Choose options</a>
                  : <button key={product.public_id} type="button" className="mt-2 min-h-11 text-left text-sm font-semibold underline"
                    onClick={() => props.onProduct?.(item.public_id)}>Choose options</button>)}
          </div>
        </div>
      </article>
    );
  }

  return (
    <section
      id={`${prefix}-menu`}
      className="mx-auto max-w-7xl
        px-4 py-8 @2xl:px-6 @4xl:px-10 @4xl:py-12">

      <div className={`mb-8 flex flex-wrap
        items-end justify-between gap-5 ${
          isElegant
            ? "flex-col items-center text-center"
            : ""
        }`}>

        <div>
          <p className="text-xs font-semibold
            uppercase tracking-[0.2em]
            text-[var(--site-muted)]">
            Discover our selection
          </p>

          <h2 className={`mt-2 text-2xl
            font-semibold @2xl:text-3xl @4xl:text-4xl ${
            isExpress
              ? "font-sans"
              : "font-serif"
          }`}>
            {isElegant
              ? "Our Menu"
              : isExpress
                ? "Explore the menu"
                : "Discover your favorites"}
          </h2>
        </div>

        <input
          type="search"
          aria-label="Search menu items"
          value={query}
          onChange={event => {
            setQuery(event.target.value);
            setSelected(null);
          }}
          placeholder="Search food and drinks..."
          className="w-full rounded-full
            border border-[var(--site-border)]
            bg-[var(--site-surface)]
            px-5 py-3 text-sm
            text-[var(--site-text)]
            @3xl:max-w-xs"
        />

      </div>

      <div className={`grid gap-6 ${
        useSidebar ? "@4xl:grid-cols-[180px_minmax(0,1fr)]"
          : ""
      }`}>

        <nav
          aria-label="Menu categories"
          className={`flex flex-wrap gap-2 ${
            useSidebar
              ? "rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)] p-3 @4xl:flex-col @4xl:self-start"
              : isElegant
                ? "justify-center"
                : ""
          }`}
        >
          {categoryButtons()}
        </nav>

        <div className="@container min-w-0">

          {detail && (
            <section
              id={`${prefix}-product-details`}
              className="mb-8 grid gap-5
                rounded-2xl border
                border-[var(--site-border)]
                bg-[var(--site-surface)]
                p-4 @3xl:grid-cols-2">

              <TemplateImage
                src={source(detail.image_url)}
                alt={detail.name}
                renderImage={renderImage}
                className="aspect-[4/3] rounded-xl"
              />

              <div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="mb-5 text-xs underline"
                >
                  Close details
                </button>

                <h3 className="break-words font-serif text-2xl">
                  {detail.name}
                </h3>

                <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed
                  text-[var(--site-muted)]">
                  {detail.description ||
                    detail.short_description}
                </p>

                {layout?.show_prices !== false && (
                  <strong className="mt-5 block text-xl">
                    {price(detail)}
                  </strong>
                )}

                <a
                  href={`#${prefix}-contact`}
                  className="mt-6 inline-flex
                    rounded-full bg-[var(--brand)]
                    px-6 py-3 text-sm font-semibold
                    text-[var(--brand-ink)]"
                >
                  Contact us
                </a>
              </div>
              <div className="@3xl:col-span-2">
                <RelatedProducts
                  item={detail}
                  content={content}
                  source={source}
                  renderImage={renderImage}
                  onProduct={openItem}
                  productHref={props.productHref}
                />
              </div>
            </section>
          )}

          <p aria-live="polite"
            className="mb-5 text-sm
              text-[var(--site-muted)]">
            {filtered.length} menu items
          </p>

          {filtered.length > 0 ? (
            <div
              data-product-grid
              style={
                layout
                  ? productGridStyle(layout)
                  : undefined
              }
              className={layout
                ? responsiveGridClass
                : `grid min-w-0 gap-4 ${
              isElegant
                ? "grid-cols-1 @4xl:grid-cols-2"
                : isMinimal
                  ? "grid-cols-1 @4xl:grid-cols-2"
                  : isExpress
                    ? "grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3"
                    : "grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4"
            }`}>
              {filtered.map(renderCard)}
            </div>
          ) : (
            <div className="rounded-xl border
              border-dashed border-[var(--site-border)]
              p-10 text-center text-sm">
              No matching menu items.
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
