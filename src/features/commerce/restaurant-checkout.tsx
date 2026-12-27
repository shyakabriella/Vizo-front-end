"use client";

import { useEffect, useRef, useState, type FormEvent, type CSSProperties } from "react";
import { z } from "zod";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { color, ink, type WebsiteContent } from "@/features/vizo-sites/content";
import { WebsiteMediaImage } from "@/features/vizo-sites/renderer";
import type { ProfessionalTemplateProps } from "@/features/vizo-sites/engine/template-types";
import { Feedback } from "@/features/vizo-sites/ui";
import { checkoutKey, minorPrice, receipt, restaurantQuote, type CommerceCatalog } from "./contract";
import { canFulfill, type Fulfillment } from "./restaurant-cart";
import { RestaurantCartPanel, RestaurantCartProvider, restaurantButton, restaurantControl, useRestaurantCart } from "./restaurant-cart-ui";
import type { DeliveryPoint } from "./delivery-map";
import { CommerceRequestError, commerceRequest } from "./request";

const label = "grid w-full min-w-0 gap-1.5 text-sm font-medium";

const field = "min-h-11 w-full min-w-0 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-base outline-none transition focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)]";

function Panel({ title, children }: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-2 border-b border-black/10 pb-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}
const methods = ["dine_in", "delivery", "pickup"] as const;
const labels = { dine_in: "Dine-in", delivery: "Delivery", pickup: "Pickup" };


function QuickLocation({
  point,
  onConfirm,
}: {
  point?: DeliveryPoint;
  onConfirm: (point?: DeliveryPoint) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);

  useEffect(() => {
    return () => { request.current += 1; };
  }, []);

  function locate() {
    setError("");

    if (!navigator.geolocation) {
      setError("Location detection is unavailable.");
      return;
    }

    const current = ++request.current;

    setLoading(true);
    onConfirm(undefined);

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (current !== request.current) return;

        onConfirm({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
        });

        setLoading(false);
      },
      () => {
        if (current !== request.current) return;

        setLoading(false);
        setError("Please allow location access and try again.");
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={locate}
        disabled={loading}
        className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-current/15 bg-white px-3 py-2 text-left disabled:opacity-60"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-lg text-[var(--brand-ink)]">
          {point ? "✓" : "◎"}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            {loading
              ? "Finding your location..."
              : point
                ? "Location detected"
                : "Use my current location"}
          </span>

          <span className="block text-xs opacity-60">
            {point
              ? "Tap to update"
              : "Automatically detect your address"}
          </span>
        </span>
      </button>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function HostedRestaurantCheckout({ content, catalog }: { content: WebsiteContent; catalog: CommerceCatalog }) {
  return <RestaurantCartProvider business={content.business.public_id} catalog={catalog} preview={false}>
    <RestaurantCheckout content={content}
      source={(url) => url && /^\/site-media\/[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(url) ? url : null}
      renderImage={(src, alt) => <WebsiteMediaImage src={src} alt={alt} />} />
  </RestaurantCartProvider>;
}

function operationKey(business: string) {
  return `vizo:restaurant:${business}:pending-request`;
}

function pendingKey(business: string) {
  const key = operationKey(business);
  try {
    const existing = sessionStorage.getItem(key);
    if (existing && /^[a-f0-9]{64}$/.test(existing)) return existing;
    const value = checkoutKey();
    sessionStorage.setItem(key, value);
    return value;
  } catch { return checkoutKey(); }
}

function clearPending(business: string) {
  try { sessionStorage.removeItem(operationKey(business)); } catch {}
}

export function RestaurantCheckout({ content, source, renderImage, onBack, modalMode = false }: Pick<ProfessionalTemplateProps, "content" | "source" | "renderImage"> & { onBack?: () => void; modalMode?: boolean }) {
  const cart = useRestaurantCart()!;
  const { catalog, lines, preview } = cart;
  const [branchId, setBranchId] = useState("");
  const [chosenMethod, setChosenMethod] = useState<Fulfillment>();
  const [discount, setDiscount] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [point, setPoint] = useState<DeliveryPoint>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const currentKey = useRef("");
  const [review, setReview] = useState<{ fingerprint: string; quote: z.infer<typeof restaurantQuote> }>();
  const [previewReviewed, setPreviewReviewed] = useState(false);
  const [order, setOrder] = useState<z.infer<typeof receipt>>();
  const [reference, setReference] = useState("");
  const [token, setToken] = useState("");
  const timezone = catalog.timezone ?? "Africa/Kigali";
  const branch = catalog.locations.find((entry) => entry.id === branchId) ?? catalog.locations[0];
  const available = methods.filter((method) => branch?.[method] && canFulfill(catalog, lines, branch.id, method));
  const method = chosenMethod && available.includes(chosenMethod) ? chosenMethod : available[0];
  const canSchedule = preview || branch?.scheduled;
  const menuHref = content.pages?.pages.find((page) => page.type === "menu" && !page.archived)?.path ?? "/#menu";
  const brand = color(
    content.professional_customization?.primary ??
    content.branding.primary_color,
    "#765039"
  );
  const payload = {
    location: branch?.id, fulfillment: method,
    ...(slot && { scheduled_at: slot }),
    ...(discount.trim() && { discount: discount.trim() }),
    ...(method === "delivery" && point && { delivery_point: point }),
    lines: lines.map(({ variant, modifiers, quantity }) => ({ variant, modifiers, quantity })),
  };
  const fingerprint = JSON.stringify(payload);
  const quote = review?.fingerprint === fingerprint ? review.quote : undefined;
  const showTime = (time: string, zone = timezone) => new Intl.DateTimeFormat(undefined,
    { dateStyle: "medium", timeStyle: "short", timeZone: zone }).format(new Date(time));

  async function run(task: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setError("");
    setBusy(true);
    try { await task(); } catch (failure) { setError(failure instanceof Error ? failure.message : "The request could not be completed."); }
    finally { running.current = false; setBusy(false); }
  }

  function resetSchedule() {
    setDate(""); setSlots([]); setSlot(""); setPoint(undefined); setReview(undefined); setPreviewReviewed(false);
  }

  function loadSlots(value: string) {
    setDate(value); setSlots([]); setSlot(""); setReview(undefined);
    if (!value || !branch || preview) return;
    void run(async () => {
      const result = await commerceRequest(z.array(z.iso.datetime({ offset: true })), "slots", { location: branch.id, date: value });
      setSlots(result);
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branch || !method || !lines.length || (canSchedule && !slot) || (method === "delivery" && !point)) {
      setError("Please select a delivery time and detect your current location.");
      return;
    }
    const form = new FormData(event.currentTarget);
    if (preview) { setPreviewReviewed(true); return; }
    if (!quote) {
      void run(async () => setReview({ fingerprint, quote: await commerceRequest(restaurantQuote, "quote", payload) }));
      return;
    }
    if (!form.has("confirmed")) return;
    void run(async () => {
      const business = content.business.public_id;
      const key = currentKey.current || pendingKey(business);
      currentKey.current = key;
      try {
        const created = await commerceRequest(receipt, "checkout", {
          cart: payload, confirmed: true, confirmed_total_minor: quote.total_minor, confirmed_currency: quote.currency,
          quote_fingerprint: quote.quote_fingerprint,
          customer: { name: form.get("name"), phone: form.get("phone"), email: form.get("email") || null, email_consent: form.has("consent") },
          ...(method === "delivery" && { address: { address: String(form.get("address") ?? "").trim() || "Current GPS location", instructions: form.get("instructions") || null } }),
          note: form.get("note") || null,
        }, key);
        setOrder(created); setReference(created.public_id); setToken(created.management_token ?? "");
        clearPending(business); currentKey.current = ""; cart.clear();
      } catch (failure) {
        if (failure instanceof CommerceRequestError && failure.status === 409 && failure.message.startsWith("The order total changed")) {
          setReview(undefined);
          clearPending(business);
          currentKey.current = "";
        }
        throw failure;
      }
    });
  }

  return <main className={modalMode
      ? "w-full min-w-0 bg-[#faf7f2] px-4 py-4 text-[#29231e] sm:px-6 sm:py-6"
      : "min-h-screen w-full min-w-0 bg-[#faf7f2] px-4 py-5 text-[#29231e] sm:px-6 sm:py-8"} style={{
    "--brand": brand, "--brand-ink": ink(brand), "--site-surface": "#fff",
  } as CSSProperties}>
    <div className="mx-auto max-w-5xl space-y-6">
{!modalMode && (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
        <a href="/" className="text-xl font-semibold tracking-tight">
          {content.business.name}
        </a>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <a href="/">Home</a>
          <a href={menuHref}>Menu</a>
          <ShoppingBag size={21} />
        </nav>
      </header>
      )}

      {!modalMode && (
onBack
        ? <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
            <ArrowLeft size={17} /> Back to the menu
          </button>
        : <a href={menuHref} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
            <ArrowLeft size={17} /> Back to the menu
          </a>
      )}

      <div>
        <h1 className={modalMode ? "text-xl font-semibold tracking-tight" : "text-2xl font-bold tracking-tight sm:text-3xl"}>
          {order ? "Order received" : "Complete your order"}
        </h1>
        <p className="mt-1 text-sm opacity-60">
          {order ? "View your order details below." : "Review your selections and delivery details."}
        </p>
      </div>
      {preview && <p role="status" className="rounded-lg bg-amber-100 p-3 text-sm">Private preview. You can try the cart and booking form. Orders are never submitted in this preview.</p>}
      <Feedback error={error} />
      {order ? <Panel title="Your order">

        <div className="mx-auto max-w-sm space-y-4">

          <div className="flex flex-col items-center gap-2 py-3 text-center">

            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-50 text-3xl text-emerald-700">
              ✓
            </div>

            <h2 className="text-xl font-bold">
              {order.status === "pending_confirmation"
                ? "Order received!"
                : "Your order"}
            </h2>

            <p className="text-sm opacity-70">
              Your order is saved in Vizo.
            </p>

          </div>

          <div className="space-y-3 rounded-2xl border border-current/10 bg-white p-4">

            {order.items.map((item, index) => (
              <div key={index} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <p>{item.quantity} × {item.snapshot.name}</p>
                  {item.snapshot.variant.toLowerCase() !== "standard" && (
                    <p className="text-xs opacity-60">{item.snapshot.variant}</p>
                  )}
                  {item.snapshot.modifiers.map(({ option }, i) => (
                    <p key={i} className="text-xs opacity-60">{option}</p>
                  ))}
                </div>
                <span className="shrink-0 font-medium">
                  {minorPrice(item.line_total_minor, order.currency)}
                </span>
              </div>
            ))}

            <div className="flex justify-between gap-3 border-t border-current/10 pt-3">
              <span className="font-medium">Total</span>
              <strong className="text-lg text-[var(--brand)]">
                {minorPrice(order.total_minor, order.currency)}
              </strong>
            </div>

            <p className="text-center text-sm capitalize">
              {order.status.replaceAll("_", " ")}
            </p>

          </div>

          {order.whatsapp_url &&
            /^https:\/\/wa\.me\/[1-9][0-9]{7,14}\?text=/.test(order.whatsapp_url) &&
            ["pending_confirmation", "confirmed"].includes(order.status) && (

            <div className="space-y-2">

              <a
                href={order.whatsapp_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#128c7e] px-4 py-3 text-center text-sm font-semibold text-white"
              >
                Send order on WhatsApp
              </a>

              <p className="text-center text-xs opacity-60">
                Open WhatsApp and press Send to notify the restaurant.
              </p>

            </div>
          )}

          {order.snapshot.scheduled_at && (
            <p className="text-center text-sm">
              {showTime(order.snapshot.scheduled_at, order.snapshot.timezone ?? timezone)}
            </p>
          )}

          {order.snapshot.delivery_review && (
            <p className="text-sm">
              The restaurant will review your delivery location.
            </p>
          )}

          {order.snapshot.fulfillment_instructions && (
            <p className="text-sm">
              {order.snapshot.fulfillment_instructions}
            </p>
          )}

          <details className="rounded-xl border border-current/10 p-3 text-sm">

            <summary className="cursor-pointer font-medium">
              Order tracking details
            </summary>

            <div className="mt-3 space-y-2">
              <p className="break-all">Reference: {order.public_id}</p>
              <label className={label}>
                Private tracking code
                <input className={field} readOnly value={token} />
              </label>
              <p className="text-xs opacity-60">
                Save these details to track your order later.
              </p>
            </div>

          </details>

          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="min-h-11 w-full text-center text-sm font-semibold text-[var(--brand)]"
            >
              Continue shopping
            </button>
          ) : (
            <a
              href={menuHref}
              className="flex min-h-11 items-center justify-center text-sm font-semibold text-[var(--brand)]"
            >
              Back to menu
            </a>
          )}

        </div>

      </Panel> : <div className="grid w-full min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
        {!!lines.length && branch && method ? <form onSubmit={submit} className="min-w-0 space-y-4">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <Panel title="Your details">
              <label className={label}>Full name<input className={field} name="name" autoComplete="name" required maxLength={150} /></label>
              <label className={label}>Phone number<input className={field} name="phone" type="tel" autoComplete="tel"
                placeholder="+250…" pattern="\+[1-9][0-9]{6,14}" required /></label>
              
            </Panel>
            <div hidden={catalog.locations.length === 1 && available.length === 1}><Panel title="Order method">
              <label hidden={catalog.locations.length === 1} className={catalog.locations.length === 1 ? "hidden" : label}>Restaurant location<select className={field} value={branch.id} onChange={(event) => {
                setBranchId(event.target.value); setChosenMethod(undefined); resetSchedule();
              }}>{catalog.locations.map((place) => <option value={place.id} key={place.id}>{place.name}</option>)}</select></label>
              <label hidden={available.length === 1} className={available.length === 1 ? "hidden" : label}>How would you like your order?<select className={field} value={method} onChange={(event) => {
                setChosenMethod(event.target.value as Fulfillment); setPoint(undefined); setReview(undefined);
              }}>{available.map((option) => <option key={option} value={option}>
                {option === "dine_in" ? `Eat at ${content.business.name}` : option === "delivery" ? "Delivery to my location" : "Pickup"}
              </option>)}</select></label>
              {method === "dine_in" && <p className="text-sm">Your meal order does not reserve a table.</p>}
            </Panel></div>
            {canSchedule && <Panel title="Delivery or collection time">
              <p className="text-sm">Times are shown in {timezone}.</p>
              <label className={label}>Preferred date<input type="date" className={field} value={date} min={
                new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
              } required onChange={(event) => loadSlots(event.target.value)} /></label>
              {preview
                ? <label className={label}>Preferred time<input className={field} type="time" required value={slot} onChange={(event) => setSlot(event.target.value)} /></label>
                : <label className={label}>Preferred time<select className={field} value={slot} required onChange={(event) => setSlot(event.target.value)}>
                  <option value="">{date && !slots.length ? "No times available" : "Select a time"}</option>
                  {slots.map((time) => <option key={time} value={time}>{showTime(time)}</option>)}
                </select></label>}
            </Panel>}
            {method === "delivery" && <Panel title="Where should we deliver?">
              

              <label className={label}>Address or landmark
                <input
                  className={field}
                  name="address"
                  placeholder="Nearby landmark (optional)"
                  autoComplete="street-address"
                  maxLength={400}
                />
              </label>
              <QuickLocation
                  key={`${branch.id}-${method}`}
                  point={point}
                  onConfirm={setPoint}
                />

              <label className={label}>
                Delivery instructions (optional)
                <textarea
                  className={`${field} w-full min-h-20 text-base`}
                  name="instructions"
                  placeholder="Building, gate, floor or other instructions"
                  maxLength={400}
                />
              </label>
            </Panel>}
            {!preview && <label className={label}>Discount code (optional)<input className={field} value={discount}
              maxLength={50} onChange={(event) => setDiscount(event.target.value)} /></label>}
            {quote && <Panel title="Review your order">
              <ul>{quote.lines.map((line, index) => <li key={index}>{line.quantity} × {line.details.name} · {line.details.variant}{line.details.modifiers.map(({ option }) => ` · ${option}`)} · {minorPrice(line.line_total_minor, quote.currency)}</li>)}</ul>
              <p>Subtotal {minorPrice(quote.subtotal_minor, quote.currency)}</p>
              {quote.discount_minor > 0 && <p>Discount −{minorPrice(quote.discount_minor, quote.currency)}</p>}
              {method === "delivery" && <p>Delivery {minorPrice(quote.delivery_fee_minor, quote.currency)}
                {quote.delivery_estimate?.minimum != null && ` · Estimated ${quote.delivery_estimate.minimum}–${quote.delivery_estimate.maximum} minutes`}</p>}
              {quote.delivery_review && <p>The restaurant must verify your location. The order stays pending until staff confirm delivery at this fee.</p>}
              <p className="font-bold">Total {minorPrice(quote.total_minor, quote.currency)}</p>
              <label className="text-sm"><input type="checkbox" name="confirmed" required /> I confirm these items, fulfillment and total</label>
            </Panel>}
            <button
              type="submit"
              disabled={busy}
              className={`${restaurantButton} min-h-12 w-full rounded-full text-base`}
            >
              {busy ? "Processing..." : preview
                ? "Review preview"
                : quote
                  ? "Confirm order"
                  : "Review order and total"}
            </button>
            {previewReviewed && <p role="status">Preview review complete. No order was submitted.</p>}
          </fieldset>
        </form> : <p>{lines.length ? "The selected branch cannot fulfill this cart. Remove an item or select another branch below." : "Add items from the menu to start an order."}
          {!!lines.length && <select aria-label="Choose another branch" className={field} value={branch?.id ?? ""} onChange={(event) => { setBranchId(event.target.value); resetSchedule(); }}>
            {catalog.locations.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
          </select>}</p>}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-6">
          <RestaurantCartPanel
            checkout
            content={content}
            source={source}
            renderImage={renderImage}
          />
          {!preview && (
            <a href={menuHref}
              className="flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold">
              + Order more products
            </a>
          )}
        </aside>
      </div>}
      {!preview && <details className="border-t border-black/10 pt-4">
        <summary className="cursor-pointer text-sm font-medium">Track an existing order</summary>
        <div className="mt-4"><Panel title="Track your order">
        <form className="grid gap-3" onSubmit={(event) => {
          event.preventDefault();
          void run(async () => setOrder(await commerceRequest(receipt, "manage", { reference, token, operation: "view" })));
        }}>
          <label className={label}>Order reference<input className={field} required value={reference} onChange={(event) => setReference(event.target.value.trim())} /></label>
          <label className={label}>Private tracking code<input className={field} required value={token} onChange={(event) => setToken(event.target.value.trim())} /></label>
          <button type="submit" className={restaurantButton} disabled={busy}>Check order status</button>
        </form>
      </Panel></div></details>}
    </div>
  </main>;
}
