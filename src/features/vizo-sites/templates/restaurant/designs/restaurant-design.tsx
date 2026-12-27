"use client";

import { sectionOrders } from "../../../customization-contract";

import {
  useId,
  useSyncExternalStore,
  useState,
  type CSSProperties,
} from "react";

import { ink, offeringsFor } from "../../../content";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { HeroRenderer } from
  "../../../component-library/heroes/hero-renderer";

import { RestaurantFooter } from
  "../components/restaurant-footer";

import { DesignHeader } from "./design-header";
import { DesignCatalog } from "./design-catalog";
import { ProductDetail } from "./product-detail";

import {
  DesignAbout,
  DesignServices,
  DesignGallery,
  DesignFaq,
} from "./design-sections";

import { RestaurantCheckout } from "@/features/commerce/restaurant-checkout";
import { RestaurantOrderModal } from "@/features/commerce/restaurant-order-modal";
import { RestaurantCartPanel, RestaurantCartProvider, previewRestaurantCatalog, restaurantButton, useRestaurantCart } from "@/features/commerce/restaurant-cart-ui";
import { countUnits, describeLine } from "@/features/commerce/restaurant-cart";
import { minorPrice, type CommerceCatalog } from "@/features/commerce/contract";
import type { RestaurantDesign } from "./registry";

type Props = ProfessionalTemplateProps & {
  design: RestaurantDesign;
  initialProductId?: string;
  commerce?: CommerceCatalog;
  menuOnly?: boolean;
  previewOrdering?: boolean;
  publicNavigation?: boolean;
};

function subscribePreview(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function showPreviewCheckout(show: boolean) {
  const url = new URL(window.location.href);
  if (show) url.searchParams.set("restaurantPreview", "checkout");
  else url.searchParams.delete("restaurantPreview");
  window.history.pushState(null, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

export function RestaurantDesignView(props: Props) {
  const catalog = props.previewOrdering ? previewRestaurantCatalog(props.content) : props.commerce;
  if (!catalog?.items.length || !catalog.locations.length) return <RestaurantDesignContent {...props} />;
  return <RestaurantCartProvider
    key={props.content.business.public_id}
    business={props.content.business.public_id} catalog={catalog} preview={Boolean(props.previewOrdering)}>
    <RestaurantDesignContent {...props} />
  </RestaurantCartProvider>;
}

function RestaurantDesignContent({
  design,
  initialProductId,
  publicNavigation = false,
  menuOnly,
  previewOrdering = false,
  ...props
}: Props) {
  const cart = useRestaurantCart();
  const previewCheckout = useSyncExternalStore(subscribePreview,
    () => new URLSearchParams(location.search).get("restaurantPreview") === "checkout", () => false);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  const openOrderModal = () => {
    setCartOpen(false);
    setOrderModalOpen(true);
  };
  const onBook = previewOrdering
    ? () => showPreviewCheckout(true)
    : publicNavigation
      ? openOrderModal
      : undefined;
  const count = cart ? countUnits(cart.lines) : 0;
  const subtotal = cart?.lines.reduce((total, line) => total + line.quantity * (describeLine(cart.catalog, line)?.unit ?? 0), 0);
  const menuPath = props.content.pages?.pages.find((page) => page.type === "menu" && !page.archived)?.path ?? "/#menu";
  const routes = props.content.pages?.offering_routes ?? props.content.offering_routes;
  const productHref = publicNavigation ? (id: string) => Object.keys(routes ?? {}).find((path) => routes?.[path] === id) : undefined;

  const prefix = `restaurant-${useId()}`;

  const [productId, setProductId] =
    useState<string | null>(initialProductId ?? null);

  const product = offeringsFor(
    props.content,
    "menu"
  ).find(item => item.public_id === productId);

  function openProduct(id: string) {
    setProductId(id);

    requestAnimationFrame(() => {
      document.getElementById(
        `${prefix}-product-page`
      )?.scrollIntoView({
        block: "start",
        behavior: "auto",
      });
    });
  }

  function backToMenu() {
    setProductId(null);

    requestAnimationFrame(() => {
      document.getElementById(
        `${prefix}-menu`
      )?.scrollIntoView({
        block: "start",
        behavior: "auto",
      });
    });
  }

  const sectionProps = {
    ...props,
    design,
    prefix,
  };

  const hero = (
    <HeroRenderer
      {...props}
      prefix={prefix}
      hero={design.hero}
    />
  );

  const catalog = (
    <DesignCatalog
      {...sectionProps}
      onProduct={openProduct}
      productHref={productHref}
    />
  );
  const about = <DesignAbout {...sectionProps} />;
  const services = <DesignServices {...sectionProps} />;
  const gallery = <DesignGallery {...sectionProps} />;
  const faq = <DesignFaq {...sectionProps} />;

  const order =
    props.content.professional_customization?.sections ??
    sectionOrders[design.id] ??
    sectionOrders["cafe-modern"];

  const elements = {
    menu: catalog,
    about,
    services,
    gallery,
    faq,
  };

  if (previewOrdering && previewCheckout && cart) {
    return <RestaurantCheckout {...props} onBack={() => { showPreviewCheckout(false); backToMenu(); }} />;
  }

  return (
    <article
      lang={props.content.website.language || undefined}
      data-restaurant-design={design.id}
      className="@container w-full min-w-0 max-w-full overflow-hidden
        bg-[var(--site-bg)]
        text-[var(--site-text)]
        font-sans"
      style={{
        "--brand": design.primary,
        "--brand-ink": ink(design.primary),
        "--site-bg": design.background,
        "--site-text": design.foreground,
        "--site-surface": design.surface,
        "--site-border": design.border,
        "--site-muted": design.muted,
      } as CSSProperties}
    >

      <DesignHeader {...sectionProps} publicNavigation={publicNavigation} />

      {previewOrdering && cart && <p className="bg-amber-100 px-4 py-2 text-sm text-slate-950">Private ordering preview</p>}

      {product ? (
        <main className={`mx-auto grid min-w-0 max-w-7xl items-start gap-4 p-4 @4xl:p-6 ${cart ? "@4xl:grid-cols-[minmax(0,5fr)_minmax(14rem,2fr)]" : ""}`}>
          <ProductDetail key={product.public_id} {...props} prefix={prefix} item={product}
            onBack={backToMenu}
            onProduct={openProduct}
            productHref={productHref}
            menuHref={publicNavigation ? menuPath : undefined}
            onOpenCart={publicNavigation ? openOrderModal : undefined} />
          {cart && <div className="hidden @4xl:block">
            <RestaurantCartPanel {...props} onBook={onBook} onContinue={publicNavigation ? () => location.assign(menuPath) : backToMenu} />
          </div>}
        </main>
      ) : (

      <main className="min-w-0 max-w-full">

        {!menuOnly && (design.id === "food-express" ? (
          <div className="mx-auto max-w-7xl px-4 pt-5">
            <div className="overflow-hidden rounded-3xl">
              {hero}
            </div>
          </div>
        ) : hero)}

        {(menuOnly ? (["menu"] as const) : order).map(section => (
          <div key={section} id={publicNavigation ? section : section === "menu" && !previewOrdering ? "menu" : undefined} className="min-w-0 max-w-full">
            {elements[section]}
          </div>
        ))}

      </main>
      )}

      {cart && <>
        {cartOpen && <div id={`${prefix}-cart`} className="mx-auto max-w-2xl px-3 py-3 pb-24" ref={(node) => {
          node?.scrollIntoView({ block: "nearest" });
        }}>
          <RestaurantCartPanel {...props} onBook={onBook} onContinue={() => {
            setCartOpen(false);
            if (publicNavigation && product) location.assign(menuPath);
            else backToMenu();
          }} />
        </div>}
        <div className={`z-20 flex flex-wrap items-center justify-between gap-2 border-y border-[var(--site-border)] bg-[var(--site-surface)] px-3 py-2 ${previewOrdering ? "" : "fixed inset-x-0 bottom-0"} ${product ? "@4xl:hidden" : ""}`}>
          <button type="button" className="min-h-11 min-w-0 break-words text-left text-sm font-semibold underline" aria-expanded={cartOpen}
            aria-controls={cartOpen ? `${prefix}-cart` : undefined} onClick={() => setCartOpen(!cartOpen)}>
            {cartOpen ? "Close cart" : "View cart"} · {count} items{count > 0 && ` · ${minorPrice(subtotal ?? 0, cart.catalog.currency)}`}
          </button>
          {count > 0 && (onBook
            ? <button className={restaurantButton} type="button" onClick={onBook}>Checkout</button>
            : <a className={restaurantButton} href="/_vizo-checkout">Book</a>)}
        </div>
        {!previewOrdering && <div className={`h-24 ${product ? "@4xl:hidden" : ""}`} />}
      </>}

      <div id={publicNavigation ? "contact" : undefined}>
        <RestaurantFooter
          content={props.content}
          prefix={prefix}
        />
      </div>

      {cart && publicNavigation && orderModalOpen && (
        <RestaurantOrderModal
          {...props}
          onClose={() => setOrderModalOpen(false)}
        />
      )}

    </article>
  );
}
