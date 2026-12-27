"use client";

import type { ReactNode } from "react";

import {
  formatPrice,
  offeringsFor,
  type Offering,
} from "../../../content";

import { relatedOfferings } from "../../../related-offerings";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { TemplateImage } from
  "../../../components/shared/template-image";

import {
  productImageClass,
  productDescriptionClass,
} from "../../../product-layout";

import {
  AddRestaurantProduct,
  useRestaurantCart,
} from "@/features/commerce/restaurant-cart-ui";

type Props = ProfessionalTemplateProps & {
  item: Offering;
  onProduct: (id: string) => void;
  productHref?: (id: string) => string | undefined;
};

export function RelatedProducts({
  item,
  content,
  source,
  renderImage,
  onProduct,
  productHref,
}: Props) {
  const cart = useRestaurantCart();

  const related = relatedOfferings(
    offeringsFor(content, "menu"),
    item,
  ).filter(candidate =>
    !productHref || Boolean(productHref(candidate.public_id))
  );

  const layout =
    content.professional_customization?.product_layout;

  function link(
    candidate: Offering,
    children: ReactNode,
    className: string,
  ) {
    const href = productHref?.(candidate.public_id);

    return href ? (
      <a href={href} className={className}
        aria-label={`View ${candidate.name}`}>
        {children}
      </a>
    ) : (
      <button type="button"
        className={className}
        aria-label={`View ${candidate.name}`}
        onClick={() => onProduct(candidate.public_id)}>
        {children}
      </button>
    );
  }

  if (!related.length) return null;

  return (
    <section
      aria-label="Related products"
      className="@container mt-8 min-w-0
        border-t border-[var(--site-border)] pt-8">

      <div className="mb-5">
        <h2 className="font-serif text-2xl font-semibold">
          Related products
        </h2>

        <p className="mt-1 text-sm text-[var(--site-muted)]">
          You may also enjoy these selections.
        </p>
      </div>

      <div className="grid min-w-0 grid-cols-1
        gap-4 @sm:grid-cols-2 @3xl:grid-cols-3">

        {related.map(candidate => {
          const image = source(candidate.image_url);

          const price = formatPrice(
            candidate,
            content.business.currency,
            content.website.language,
          );

          const product = cart?.catalog.items.find(
            entry => entry.public_id === candidate.public_id
          );

          return (
            <article
              key={candidate.public_id}
              className="group flex min-w-0 flex-col
                overflow-hidden rounded-xl
                border border-[var(--site-border)]
                bg-[var(--site-surface)]">

              {image && link(
                candidate,
                <TemplateImage
                  src={image}
                  alt={candidate.name}
                  renderImage={renderImage}
                  className={`${
                    layout
                      ? productImageClass(layout)
                      : "aspect-[4/3]"
                  } w-full overflow-hidden
                    [&_img]:object-cover
                    [&_img]:transition-transform
                    motion-safe:group-hover:[&_img]:scale-105`}
                />,
                "block w-full overflow-hidden cursor-pointer"
              )}

              <div className="flex min-w-0 flex-1
                flex-col gap-2 p-3">

                {candidate.category_name && (
                  <span className="text-[10px] uppercase
                    tracking-wide text-[var(--site-muted)]">
                    {candidate.category_name}
                  </span>
                )}

                <h3 className="break-words text-sm
                  font-semibold @md:text-base">
                  {link(
                    candidate,
                    candidate.name,
                    "text-left hover:underline cursor-pointer"
                  )}
                </h3>

                {(candidate.short_description ||
                  candidate.description) && (
                  <p className={`break-words text-xs
                    leading-relaxed text-[var(--site-muted)]
                    ${layout
                      ? productDescriptionClass(layout)
                      : "line-clamp-2"}`}>
                    {candidate.short_description ||
                      candidate.description}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap
                  items-center justify-between gap-2 pt-2">

                  {layout?.show_prices !== false && price && (
                    <strong className="text-sm">{price}</strong>
                  )}

                  {link(
                    candidate,
                    "View details",
                    "text-xs font-semibold underline underline-offset-4"
                  )}

                </div>

                {product &&
                  product.variants.length === 1 &&
                  product.modifiers.length === 0 && (
                    <div className="pt-1">
                      <AddRestaurantProduct
                        key={product.public_id}
                        product={product}
                      />
                    </div>
                )}

                {product && (
                  product.variants.length !== 1 ||
                  product.modifiers.length > 0
                ) && link(
                  candidate,
                  "Choose options",
                  "text-left text-sm font-semibold underline"
                )}

              </div>
            </article>
          );
        })}

      </div>
    </section>
  );
}
