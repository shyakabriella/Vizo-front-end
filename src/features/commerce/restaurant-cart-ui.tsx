"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { currency, minorPrice, type CommerceCatalog, type CommerceProduct } from "./contract";
import { countUnits, describeLine, lineKey, readRestaurantCart, restaurantCartKey, updateLine, type RestaurantLine } from "./restaurant-cart";
import type { WebsiteContent } from "@/features/vizo-sites/content";
import { TemplateImage } from "@/features/vizo-sites/components/shared/template-image";
import type { ProfessionalTemplateProps } from "@/features/vizo-sites/engine/template-types";

const changeEvent = "vizo-restaurant-cart";
const fallbackStorage = new Map<string, string>();
const blank = '{"version":1,"lines":[]}';
export const restaurantButton = "inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--brand-ink)] disabled:opacity-50";
export const restaurantControl = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-current/20 px-3 py-2 text-sm font-semibold";

function subscribe(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

function read(key: string) {
  try { return localStorage.getItem(key) ?? blank; }
  catch { return fallbackStorage.get(key) ?? blank; }
}

function save(key: string, lines: RestaurantLine[]) {
  const value = JSON.stringify({ version: 1, lines });
  try { localStorage.setItem(key, value); }
  catch { fallbackStorage.set(key, value); }
  window.dispatchEvent(new Event(changeEvent));
}

type Cart = {
  catalog: CommerceCatalog;
  lines: RestaurantLine[];
  ready: boolean;
  preview: boolean;
  update: (line: RestaurantLine, quantity: number, increment?: boolean) => string | undefined;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
export const useRestaurantCart = () => useContext(CartContext);

export function RestaurantCartProvider({ business, preview, catalog, children }: {
  business: string; preview: boolean; catalog: CommerceCatalog; children: ReactNode;
}) {
  const key = restaurantCartKey(business, preview);
  const getSnapshot = useCallback(() => read(key), [key]);
  const stored = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const lines = useMemo(() => readRestaurantCart(stored, catalog), [stored, catalog]);
  const value: Cart = {
    catalog, lines, ready: Boolean(stored), preview,
    clear: () => save(key, []),
    update(line, quantity, increment = false) {
      const latest = readRestaurantCart(read(key), catalog);
      const current = latest.find((row) => lineKey(row) === lineKey(line));
      const next = updateLine(catalog, latest, line, increment ? (current?.quantity ?? 0) + quantity : quantity);
      if (next.lines) save(key, next.lines);
      return next.error;
    },
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function previewRestaurantCatalog(content: WebsiteContent): CommerceCatalog {
  const parsed = currency.safeParse(content.business.currency);
  const code = parsed.success ? parsed.data : "RWF";
  const branch = { id: "preview", name: content.locations[0]?.name ?? content.business.name,
    latitude: Number(content.locations[0]?.coordinates.latitude ?? NaN) || null,
    longitude: Number(content.locations[0]?.coordinates.longitude ?? NaN) || null,
    dine_in: true, pickup: true, delivery: true, scheduled: true, zones: [] };
  return {
    currency: code, timezone: content.business.timezone ?? "Africa/Kigali", page: 1, last_page: 1, locations: [branch],
    items: content.catalog.offerings.flatMap((item) => item.type === "menu_item" && item.is_available && item.price != null && Number.isFinite(Number(item.price)) && Number(item.price) >= 0
      ? [{ public_id: item.public_id, name: item.name, type: "menu_item",
          minimum_quantity: 1, maximum_quantity: 100, modifiers: [],
          variants: [{ public_id: item.public_id, name: "Standard", price_minor: Math.round(Number(item.price) * (code === "RWF" ? 1 : 100)) }],
          locations: [branch] }]
      : []),
  };
}

export function AddRestaurantProduct({
  product,
  detailMode = false,
  menuHref,
}: {
  product: CommerceProduct;
  detailMode?: boolean;
  menuHref?: string;
}) {
  const cart = useRestaurantCart();

  const [variant, setVariant] = useState(
    product.variants[0]?.public_id ?? ""
  );

  const [selections, setSelections] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(
    Math.max(1, product.minimum_quantity)
  );

  const [feedback, setFeedback] = useState("");
  const [added, setAdded] = useState(false);

  const selected = product.variants.find(
    item => item.public_id === variant
  );

  if (!cart || !selected) return null;

  const units = countUnits(
    cart.lines.filter(
      line => line.product === product.public_id
    )
  );

  const remaining = Math.max(
    0, product.maximum_quantity - units
  );

  const optionsValid = product.modifiers.every(group => {
    const count = group.options.filter(
      option => selections.includes(option.public_id)
    ).length;

    return count >= group.minimum_selections &&
      count <= group.maximum_selections;
  });

  const modifierPrice = product.modifiers.reduce(
    (total, group) => total + group.options
      .filter(option => selections.includes(option.public_id))
      .reduce((sum, option) => sum + option.price_minor, 0),
    0
  );

  const effectiveQuantity = detailMode
    ? quantity
    : Math.max(1, product.minimum_quantity - units);

  const linePrice =
    (selected.price_minor + modifierPrice) * effectiveQuantity;

  function addOrder() {
    if (!cart || !optionsValid) return;

    const error = cart.update({
      product: product.public_id,
      variant,
      modifiers: selections,
      quantity: effectiveQuantity,
    }, effectiveQuantity, true);

    if (error) {
      setFeedback(error);
      setAdded(false);
      return;
    }

    setFeedback(`${product.name} added to your order.`);
    setAdded(true);
  }

  if (
    detailMode &&
    product.variants.length === 1 &&
    product.modifiers.length === 0
  ) {
    return (
      <div className="w-full min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-3">

          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-current/15 p-1">

            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= Math.max(1, product.minimum_quantity - units)}
              onClick={() => {
                setQuantity(q => Math.max(1, product.minimum_quantity - units, q - 1));
                setFeedback("");
              }}
              className="flex size-11 items-center justify-center rounded-full text-xl disabled:opacity-30"
            >
              −
            </button>

            <span
              aria-live="polite"
              className="min-w-7 text-center font-semibold"
            >
              {quantity}
            </span>

            <button
              type="button"
              aria-label="Increase quantity"
              disabled={quantity >= remaining}
              onClick={() => {
                setQuantity(q => Math.min(remaining, q + 1));
                setFeedback("");
              }}
              className="flex size-11 items-center justify-center rounded-full text-xl disabled:opacity-30"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!cart.ready || !optionsValid || quantity > remaining}
            onClick={addOrder}
            className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-[var(--brand)] px-5 text-center text-sm font-semibold text-[var(--brand-ink)] disabled:opacity-40"
          >
            {remaining === 0
              ? "Maximum reached"
              : `Add · ${minorPrice(linePrice, cart.catalog.currency)}`}
          </button>

        </div>

        {feedback && (
          <p role="status" className="text-sm">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-4">

      {product.variants.length > 1 && (
        <label className="grid gap-2 text-sm font-medium">
          Select option

          <select
            value={variant}
            className="min-h-12 w-full rounded-xl border border-current/20 bg-transparent px-3"
            onChange={event => {
              setVariant(event.target.value);
              setAdded(false);
              setFeedback("");
            }}
          >
            {product.variants.map(item => (
              <option
                key={item.public_id}
                value={item.public_id}
              >
                {item.name} · {
                  minorPrice(item.price_minor, cart.catalog.currency)
                }
              </option>
            ))}
          </select>
        </label>
      )}

      {product.modifiers.map(group => (
        <fieldset
          key={group.public_id}
          className="space-y-2 rounded-xl border border-current/15 p-3"
        >
          <legend className="px-1 text-sm font-semibold">
            {group.name}
          </legend>

          {group.options.map(option => (
            <label
              key={option.public_id}
              className="flex min-h-11 items-center gap-3 text-sm"
            >
              <input
                type="checkbox"
                checked={selections.includes(option.public_id)}
                onChange={event => {
                  const checked = event.target.checked;

                  setAdded(false);
                  setFeedback("");

                  setSelections(previous => {
                    if (!checked) {
                      return previous.filter(
                        id => id !== option.public_id
                      );
                    }

                    const ids = group.options.map(
                      item => item.public_id
                    );

                    if (group.maximum_selections === 1) {
                      return [
                        ...previous.filter(id => !ids.includes(id)),
                        option.public_id
                      ];
                    }

                    const count = previous.filter(
                      id => ids.includes(id)
                    ).length;

                    if (count >= group.maximum_selections) {
                      return previous;
                    }

                    return [...previous, option.public_id];
                  });
                }}
              />

              <span className="min-w-0 break-words">
                {option.name}

                {option.price_minor > 0 && (
                  <span className="ml-2 opacity-70">
                    +{minorPrice(
                      option.price_minor,
                      cart.catalog.currency
                    )}
                  </span>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      ))}

      {detailMode && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">

            

            <div className="inline-flex items-center gap-2 rounded-full border border-current/15 p-1">

              <button
                type="button"
                aria-label="Decrease quantity"
                className={restaurantControl}
                disabled={quantity <= Math.max(
                  1, product.minimum_quantity - units
                )}
                onClick={() => {
                  setQuantity(q => Math.max(
                    1,
                    product.minimum_quantity - units,
                    q - 1
                  ));
                  setAdded(false);
                }}
              >
                −
              </button>

              <span
                aria-live="polite"
                className="min-w-8 text-center text-lg font-bold"
              >
                {quantity}
              </span>

              <button
                type="button"
                aria-label="Increase quantity"
                className={restaurantControl}
                disabled={quantity >= remaining}
                onClick={() => {
                  setQuantity(q => Math.min(remaining, q + 1));
                  setAdded(false);
                }}
              >
                +
              </button>

            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-4">
            <span className="text-sm">
              Product subtotal
            </span>

            <strong className="text-xl">
              {minorPrice(
                linePrice,
                cart.catalog.currency
              )}
            </strong>
          </div>
        </>
      )}

      <button
        type="button"
        className={`${restaurantButton} ${
          detailMode ? "min-h-14 rounded-full px-7 text-base" : ""
        }`}
        disabled={
          !cart.ready ||
          !optionsValid ||
          effectiveQuantity > remaining
        }
        onClick={addOrder}
      >
        {remaining === 0
          ? "Maximum quantity reached"
          : detailMode
            ? `Add · ${minorPrice(linePrice, cart.catalog.currency)}`
            : "Add to cart"}
      </button>

      {feedback && (
        <p role="status" className="break-words text-sm">
          {feedback}
        </p>
      )}

      {detailMode && added && (
        <div className="grid gap-3 rounded-xl border border-current/15 p-3 sm:grid-cols-2">

          <a
            href={menuHref ?? "/#menu"}
            className="flex min-h-12 items-center justify-center rounded-xl border border-current/20 px-3 text-center text-sm font-semibold"
          >
            + Order more
          </a>

          {!cart.preview && (
            <a
              href="/_vizo-checkout"
              className={`${restaurantButton} min-h-12 text-center`}
            >
              Proceed to checkout
            </a>
          )}

        </div>
      )}

    </div>
  );
}

export function RestaurantCartPanel({ content, source, renderImage, onBook, onContinue, checkout = false }: Pick<ProfessionalTemplateProps, "content" | "source" | "renderImage"> & {
  onBook?: () => void; onContinue?: () => void; checkout?: boolean;
}) {
  const cart = useRestaurantCart();
  const [message, setMessage] = useState("");
  if (!cart) return null;
  const subtotal = cart.lines.reduce((total, line) => total + line.quantity * (describeLine(cart.catalog, line)?.unit ?? 0), 0);
  return <section aria-label="Shopping cart" className="min-w-0 space-y-3 rounded-xl border border-current/20 bg-[var(--site-surface)] p-3">
    <h2 className="font-bold">Cart · {countUnits(cart.lines)} items</h2>
    {!cart.lines.length && <p className="text-sm">Your cart is empty.</p>}
    {cart.lines.map((line) => {
      const details = describeLine(cart.catalog, line);
      if (!details) return null;
      const offering = content.catalog.offerings.find((item) => item.public_id === line.product);
      const change = (delta: number) => setMessage(cart.update(line, line.quantity + delta) ?? "");
      return <div key={lineKey(line)} className="space-y-2 border-b border-current/15 pb-2 text-sm">
        <div className="flex items-start gap-2">
          {offering?.image_url && <TemplateImage src={source(offering.image_url)} alt="" renderImage={renderImage}
            className="size-12 shrink-0 overflow-hidden rounded [&_img]:object-cover" />}
          <div className="min-w-0 break-words">
            <p className="font-semibold">{details.product.name}</p>
            <p>{[details.variant.name, ...details.options.map((option) => option.name)].join(" · ")}</p>
            <p>{minorPrice(details.unit, cart.catalog.currency)} each · {minorPrice(details.unit * line.quantity, cart.catalog.currency)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={restaurantControl} aria-label={`Decrease ${details.product.name}`} onClick={() => change(-1)}>−</button>
          <span>{line.quantity}</span>
          <button type="button" className={restaurantControl} aria-label={`Increase ${details.product.name}`} onClick={() => change(1)}>+</button>
          <button type="button" className="min-h-11 text-xs underline" onClick={() => { cart.update(line, 0); setMessage(""); }}>Remove</button>
        </div>
      </div>;
    })}
    {!!cart.lines.length && <>
      <p className="text-sm font-semibold">Estimated subtotal {minorPrice(subtotal, cart.catalog.currency)}</p>
      <button className="min-h-11 text-sm underline" type="button" onClick={() => { cart.clear(); setMessage(""); }}>Clear cart</button>
    </>}
    {message && <p role="status" className="text-sm">{message}</p>}
    {onContinue && <button className="block min-h-11 text-sm underline" type="button" onClick={onContinue}>Continue shopping</button>}
    {!checkout && (onBook
      ? <button className={restaurantButton} type="button" disabled={!cart.lines.length} onClick={onBook}>Book</button>
      : !!cart.lines.length && <a className={restaurantButton} href="/_vizo-checkout">Book</a>)}
  </section>;
}
