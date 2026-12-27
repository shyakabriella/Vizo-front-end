"use client";

import { ArrowLeft, ShoppingBag } from "lucide-react";
import { formatPrice, type Offering } from "../../../content";
import type { ProfessionalTemplateProps } from "../../../engine/template-types";
import { TemplateImage } from "../../../components/shared/template-image";
import {
  AddRestaurantProduct,
  useRestaurantCart,
} from "@/features/commerce/restaurant-cart-ui";

type Props = ProfessionalTemplateProps & {
  item: Offering;
  prefix: string;
  onBack: () => void;
  menuHref?: string;
  onOpenCart?: () => void;
  onProduct: (id: string) => void;
  productHref?: (id: string) => string | undefined;
};

export function ProductDetail({
  item,
  prefix,
  content,
  source,
  renderImage,
  onBack,
  menuHref,
  onOpenCart,
}: Props) {
  const cart = useRestaurantCart();

  const product = cart?.catalog.items.find(
    entry => entry.public_id === item.public_id
  );

  const cartCount = cart?.lines.reduce(
    (total, line) => total + line.quantity,
    0
  ) ?? 0;

  const description = (
    item.short_description ||
    item.description ||
    ""
  ).split(/\n\s*\n/)[0];

  const backClass =
    "inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--site-border)] px-4 text-sm font-semibold";

  return (
    <section
      id={`${prefix}-product-page`}
      className="@container mx-auto w-full min-w-0 max-w-6xl py-4 @3xl:py-8"
    >

      <div className="mb-5 flex items-center justify-between gap-3">

        {menuHref ? (
          <a href={menuHref} className={backClass}>
            <ArrowLeft size={19} />
            Back to the menu
          </a>
        ) : (
          <button
            type="button"
            onClick={onBack}
            className={backClass}
          >
            <ArrowLeft size={19} />
            Back to the menu
          </button>
        )}

        {cart && !cart.preview && (
          <a
            href="/_vizo-checkout"
            onClick={(event) => {
              if (onOpenCart && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                event.preventDefault();
                onOpenCart();
              }
            }}
            aria-label={`Shopping bag, ${cartCount} items`}
            className="relative flex size-12 shrink-0 items-center justify-center rounded-full border border-[var(--site-border)]"
          >
            <ShoppingBag size={22} />

            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-[var(--brand)] px-1 text-xs text-[var(--brand-ink)]">
                {cartCount}
              </span>
            )}
          </a>
        )}
      </div>

      <div className="grid min-w-0 gap-6 @3xl:grid-cols-2 @3xl:gap-10">

        <TemplateImage
          src={source(item.image_url)}
          alt={item.name}
          renderImage={renderImage}
          className="aspect-[4/3] w-full overflow-hidden rounded-2xl [&_img]:object-cover"
        />

        <div className="flex min-w-0 flex-col items-start gap-4">

          {item.category_name && (
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">
              {item.category_name}
            </p>
          )}

          <h1 className="break-words text-2xl font-bold leading-tight @3xl:text-4xl">
            {item.name}
          </h1>

          {description && (
            <p className="line-clamp-3 break-words text-sm leading-relaxed text-[var(--site-muted)] @3xl:text-base">
              {description}
            </p>
          )}

          {content.professional_customization?.product_layout?.show_prices !== false && (
            <p className="text-2xl font-bold text-[var(--brand)]">
              {formatPrice(
                item,
                content.business.currency,
                content.website.language
              )}
            </p>
          )}

          <div className="mt-4 w-full min-w-0 @3xl:mt-auto">

            {product ? (
              <AddRestaurantProduct
                key={product.public_id}
                product={product}
                detailMode
                menuHref={menuHref}
              />
            ) : (
              <p className="text-sm text-[var(--site-muted)]">
                Currently unavailable for online ordering.
              </p>
            )}

          </div>
        </div>
      </div>
    </section>
  );
}
