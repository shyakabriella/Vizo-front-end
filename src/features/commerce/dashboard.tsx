"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { Feedback, Panel, button, field, useRequest } from "@/features/vizo-sites/ui";
import { api, getApiErrorMessage } from "@/lib/api";
import { DeliveryMap } from "./delivery-map";
import { minorPrice } from "./contract";

type Currency = "RWF" | "USD" | "EUR";
type Api = <T>(path: string, method?: "get" | "put" | "post", data?: object, signal?: AbortSignal, key?: string) => Promise<T>;
type Page<T> = { items: T[]; page: number; last_page: number; total: number };
type Settings = {
  enabled: boolean; manual_confirmation: boolean; pending_minutes: number; allow_pickup: boolean; allow_delivery: boolean;
  restaurant_dine_in?: boolean; email_notifications: boolean; notify_owner: boolean; minimum_order_minor: number; currency: Currency;
};
type Readiness = {
  fulfillment_selected: boolean; active_branch: boolean; hours_configured: boolean; scheduled_branch: boolean;
  delivery_zone: boolean; ready_products: number; published_website: boolean; approved_product: boolean;
  platform_public_ordering: boolean;
};
type Setup = { readiness?: Readiness; email_delivery_enabled?: boolean; settings: Settings; configured: boolean; activation_available: boolean; permissions: Record<string, boolean> };
type Branch = RestaurantBranch & { id: string | null; location: string; name: string; active: boolean; allow_pickup: boolean; allow_delivery: boolean; preparation_minutes: number; location_offers_delivery: boolean; fulfillment_instructions: string | null; minimum_order_minor: number };
type RestaurantBranch = { restaurant_scheduling?: boolean; restaurant_dine_in?: boolean; restaurant_notice_minutes?: number; restaurant_horizon_days?: number };
type Locations = { items: Branch[] };
type Variant = { stock_balances?: number; public_id: string; variant_key: string; name: string; sku: string | null; barcode: string | null; attributes: Record<string, string> | null; price_minor: number; compare_at_minor: number | null; track_inventory: boolean; active: boolean; sort_order: number };
type ModifierOption = { option_key: string; name: string; price_minor: number; active: boolean; sort_order: number };
type ModifierGroup = { group_key: string; name: string; description: string | null; minimum_selections: number; maximum_selections: number; active: boolean; sort_order: number; options: ModifierOption[] };
type ProductConfig = { active: boolean; minimum_quantity: number; maximum_quantity: number; preparation_minutes: number | null; allow_pickup: boolean; allow_delivery: boolean; variants: Variant[]; modifier_groups: ModifierGroup[]; locations: { location: string; active: boolean; allow_pickup: boolean; allow_delivery: boolean }[] };
type Product = { ordering_readiness?: keyof typeof orderingReadiness; standard_price_minor?: number | null; currency?: Currency; offering: string; name: string; type: string; status: string; commerce: ProductConfig | null };
type Inventory = { public_id: string; location: string; variant: Pick<Variant, "public_id" | "name" | "sku">; on_hand: number; reserved: number; available: number; low_stock: boolean; revision: number; low_stock_threshold: number };
type Movement = { public_id: string; event: string; on_hand_before: number; on_hand_after: number; reason: string; created_at: string };
type Order = { snapshot?: { scheduled_at?: string; timezone?: string; delivery_review?: boolean }; payment_status?: string; public_id: string; status: string; fulfillment_type: string; currency: Currency; total_minor: number; total_quantity: number; location: string | null; created_at: string };
type Detail = Order & {
  allowed_transitions: string[]; customer?: { name: string; phone: string; email?: string } | null;
  customer_note?: string; delivery_address?: { address: string; instructions?: string; latitude?: number | string; longitude?: number | string };
  items: { quantity: number; line_total_minor: number; snapshot: { name: string; variant: string; modifiers: { option: string }[] } }[];
  history: { to_status: string; created_at: string }[]; subtotal_minor: number; discount_minor: number; delivery_fee_minor: number;
};
type Metrics = { placed_orders: number; completed_orders: number; statuses: Record<string, number>;
  completed_value: { currency: Currency; value_minor: string; average_minor: string }[];
  low_stock_variants: number; discounted_orders: number; cancelled_or_rejected_basis_points: number;
  branches: { location: string; name: string; orders: number }[]; fulfillment: Record<string, number>;
  popular_variants: { variant: string; product: string; variant_name: string; quantity: string | number }[];
  popular_products: { offering: string; product: string; quantity: string | number }[];
  recent_orders: Pick<Order, "public_id" | "status" | "currency" | "total_minor" | "created_at">[] };
type Promotion = { public_id: string; name: string; code?: string; zone_key?: string; location?: string; active: boolean; currency: Currency; [key: string]: unknown };
const orderingReadiness = {
  ready: "Ready for ordering setup",
  missing_variant: "Add an active variant",
  inactive: "Check menu availability and activate this product",
  missing_modifiers: "Configure the required modifier options",
  missing_stock: "Add available branch inventory",
  missing_fulfillment: "Assign an active branch and supported fulfillment",
};
const sections = ["Setup", "Overview", "Products", "Inventory", "Orders", "Delivery", "Discounts", "Customers", "Analytics", "Settings"] as const;
const friendly = (name: string) => name.replaceAll("_", " ");
function scheduled(snapshot: NonNullable<Order["snapshot"]>) {
  if (!snapshot.scheduled_at) return "";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: snapshot.timezone ?? "UTC" })
    .format(new Date(snapshot.scheduled_at));
}

function statusLabel(status: string, method: string) {
  return status === "ready_for_pickup" && method === "dine_in" ? "Ready" : friendly(status);
}

const label = "grid gap-1 text-sm font-medium";
const grid = "grid gap-3 sm:grid-cols-2";
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const number = (form: FormData, key: string) => Number(text(form, key));
const optional = (form: FormData, key: string) => text(form, key) || null;
const optionalNumber = (form: FormData, key: string) => text(form, key) ? number(form, key) : null;

export function CommerceDashboard() {
  const { selectedBusinessId, isLoading } = useBusinessWorkspace();
  if (isLoading) return <p role="status">Loading businesses…</p>;
  return selectedBusinessId ? <Workspace id={selectedBusinessId} key={selectedBusinessId} /> : <p>Select a business to manage commerce.</p>;
}

function Workspace({ id }: { id: string }) {
  const [section, setSection] = useState<(typeof sections)[number]>("Setup");
  const [generation, setGeneration] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const client: Api = useCallback(async (path, method = "get", data, signal, key) => {
    const response = await api.request({ method, url: `/businesses/${encodeURIComponent(id)}/commerce${path}`, data, signal,
      headers: key ? { "Idempotency-Key": key } : undefined });
    return response.data.data;
  }, [id]);
  const load = useCallback((signal: AbortSignal) => client<Setup>("/configuration", "get", undefined, signal), [client]);
  const setup = useRequest(load);
  const [refreshedSetup, setRefreshedSetup] = useState<Setup>();
  const config = refreshedSetup ?? setup?.value;
  const branchLoad = useCallback((signal: AbortSignal) => client<Locations>("/locations", "get", undefined, signal), [client]);
  const branches = useRequest(branchLoad);
  const [editedBranches, setEditedBranches] = useState<Record<string, Branch>>({});
  const locations = (branches?.value?.items ?? []).map((branch) => editedBranches[branch.location] ?? branch);

  async function save(task: () => Promise<unknown>) {
    setError(""); setNotice(""); setBusy(true);
    try {
      await task();
      setNotice("Changes saved.");
      setGeneration((value) => value + 1);
      await client<Setup>("/configuration").then(setRefreshedSetup, () => undefined);
    }
    catch (failure) { setError(getApiErrorMessage(failure, "Commerce request failed.")); }
    finally { setBusy(false); }
  }

  return <div className="min-w-0 space-y-4">
    <h1 className="text-2xl font-semibold">Commerce</h1>
    {!config ? <Panel title="Commerce workspace"><Feedback error={setup?.error ?? null} />{!setup?.error && <p role="status">Loading commerce…</p>}</Panel> : <>
      <nav className="flex flex-wrap gap-2" aria-label="Commerce sections">
        {sections.filter((item) =>
          (config.permissions.view_analytics || !["Overview", "Analytics"].includes(item))
          && (item !== "Customers" || config.permissions.view_customers)).map((item) =>
          <button type="button" className={section === item ? button : field} key={item}
            aria-current={section === item ? "page" : undefined} onClick={() => { setSection(item); setNotice(""); setError(""); }}>{item}</button>)}
      </nav>
      <Feedback error={error || branches?.error || null} />{notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
      {section === "Setup" && <SetupGuide id={id} config={config} onNavigate={setSection} />}
      {section === "Overview" && config.permissions.view_analytics && <Analytics client={client} overview />}
      {section === "Analytics" && <Analytics client={client} />}
      {section === "Products" && <Products client={client} generation={generation} write={Boolean(config.permissions.manage_catalog)} locations={locations} save={save} busy={busy} />}
      {section === "Inventory" && <InventoryPanel client={client} generation={generation} write={Boolean(config.permissions.manage_inventory)} locations={locations} save={save} busy={busy} />}
      {section === "Orders" && <Orders client={client} generation={generation} permissions={config.permissions} locations={locations} save={save} busy={busy} />}
      {section === "Delivery" && <><Panel title="Branch fulfillment">
        <p className="text-sm">Scheduled orders use each branch’s weekly opening hours and special hours. Set the branch’s notice period and booking horizon here.</p>
        <Link className={field} href="/dashboard/opening-hours">Manage opening and special hours</Link>
        {locations.length === 0 && <p>No business locations are configured.</p>}
        {locations.map((branch) => <details className="rounded border border-slate-200 p-3" key={branch.location}>
          <summary>{branch.name} · {branch.active ? "Active" : "Inactive"}</summary>
          {config.permissions.manage_delivery && <form className="mt-3 space-y-3" onSubmit={(event) => {
            event.preventDefault(); const data = new FormData(event.currentTarget);
            void save(async () => {
              const updated = await client<Branch>("/locations", "put", {
                location: branch.location, active: data.has("active"), allow_pickup: data.has("allow_pickup"),
                allow_delivery: data.has("allow_delivery"), preparation_minutes: number(data, "preparation_minutes"),
                fulfillment_instructions: optional(data, "fulfillment_instructions"),
                minimum_order_minor: number(data, "minimum_order_minor"),
                restaurant_scheduling: data.has("restaurant_scheduling"), restaurant_dine_in: data.has("restaurant_dine_in"),
                restaurant_notice_minutes: number(data, "restaurant_notice_minutes"), restaurant_horizon_days: number(data, "restaurant_horizon_days"),
              });
              setEditedBranches((prior) => ({ ...prior, [branch.location]: updated }));
            });
          }}>
            <Toggle name="active" title="Accept orders at this branch" value={branch.active} />
            <Toggle name="allow_pickup" title="Pickup" value={branch.allow_pickup} />
            {branch.location_offers_delivery && <Toggle name="allow_delivery" title="Delivery" value={branch.allow_delivery} />}
            <Toggle name="restaurant_scheduling" title="Accept scheduled restaurant orders" value={Boolean(branch.restaurant_scheduling)} />
            <Toggle name="restaurant_dine_in" title="Allow dine-in at this branch" value={Boolean(branch.restaurant_dine_in)} />
            <Input name="restaurant_notice_minutes" title="Minimum scheduling notice in minutes" type="number" value={branch.restaurant_notice_minutes ?? 30} />
            <Input name="restaurant_horizon_days" title="Schedule up to this many days ahead" type="number" value={branch.restaurant_horizon_days ?? 30} />
            <Input name="preparation_minutes" title="Preparation minutes" type="number" value={branch.preparation_minutes} />
            <Input name="minimum_order_minor" title="Branch minimum in minor units" type="number" value={branch.minimum_order_minor ?? 0} />
            <Input name="fulfillment_instructions" title="Fulfillment instructions" value={branch.fulfillment_instructions ?? ""} optional />
            <button className={button} disabled={busy}>Save branch</button>
          </form>}
        </details>)}
      </Panel><Promotions zones client={client} generation={generation} locations={locations} write={Boolean(config.permissions.manage_delivery)} save={save} busy={busy} /></>}
      {section === "Discounts" && <Promotions client={client} generation={generation} locations={locations} write={Boolean(config.permissions.manage_discounts)} save={save} busy={busy} />}
      {section === "Customers" && config.permissions.view_customers && <Customers client={client} />}
      {section === "Settings" && <SettingsPanel client={client} initial={config} save={save} busy={busy} />}
    </>}
  </div>;
}

type Editing = { client: Api; generation: number; write: boolean; locations: Branch[]; save: (task: () => Promise<unknown>) => Promise<void>; busy: boolean };

function SetupGuide({ id, config, onNavigate }: {
  id: string; config: Setup; onNavigate: (section: (typeof sections)[number]) => void;
}) {
  const readiness = config.readiness;
  const settings = config.settings;
  const scheduled = Boolean(settings.restaurant_dine_in || readiness?.scheduled_branch);
  const steps = [
    { title: "Business settings and confirmation", done: config.configured && readiness?.fulfillment_selected, section: "Settings",
      detail: "Choose fulfillment methods, minimum order, confirmation policy, and notification preferences." },
    { title: "Branch fulfillment and scheduling", done: readiness?.active_branch && (!scheduled || readiness.scheduled_branch), section: "Delivery",
      detail: "Activate a branch and set preparation time, booking notice, and advance booking limits." },
    { title: "Opening and special hours", done: readiness?.hours_configured, href: "/dashboard/opening-hours",
      detail: "Review weekly hours and record any special hours or closures." },
    { title: "Delivery coverage and pricing", done: readiness?.delivery_zone, skipped: !settings.allow_delivery, section: "Delivery",
      detail: "Define coverage, fees, minimum order, and any free-delivery threshold." },
    { title: "Menu products and inventory", done: (readiness?.ready_products ?? 0) > 0, section: "Products",
      detail: `${readiness?.ready_products ?? 0} products have a usable variant, fulfillment, and any required stock. Check each item you plan to sell.` },
    { title: "Approved website and menu", done: readiness?.published_website && readiness.approved_product, href: "/dashboard/website?tab=publication",
      detail: "Use the existing website approval process and verify the hosted domain." },
    { title: "Public activation", done: readiness?.platform_public_ordering && settings.enabled, section: "Settings",
      detail: readiness?.platform_public_ordering ? "A platform administrator can activate a business that passes the checks."
        : "Public ordering is disabled on the platform." },
  ] as const;
  const required = steps.filter((step) => !("skipped" in step && step.skipped));
  const next = required.find((step) => !step.done);
  return <Panel title="Restaurant setup">
    <p className="text-sm" role="status">{required.filter((step) => step.done).length} of {required.length} steps complete</p>
    {next && ("href" in next
      ? <Link className={button} href={next.href}>Continue setup</Link>
      : <button className={button} type="button" onClick={() => onNavigate(next.section)}>Continue setup</button>)}
    <ol className="divide-y divide-slate-200">
      {steps.map((step) => <li key={step.title} className="flex flex-wrap items-start justify-between gap-3 py-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3 className="font-semibold">{step.title}</h3>
          <p className="text-sm text-slate-600">{step.detail}</p>
          <p className="mt-1 text-sm font-medium">{("skipped" in step && step.skipped) ? "Optional · delivery is off" : step.done ? "Complete" : "Needs setup"}</p>
        </div>
        {"href" in step ? <Link className={field} href={step.href} aria-label={`Open ${step.title.toLowerCase()}`}>Open</Link>
          : <button className={field} type="button" onClick={() => onNavigate(step.section)} aria-label={`Open ${step.title.toLowerCase()}`}>Open</button>}
      </li>)}
    </ol>
    <div className="flex flex-wrap gap-2">
      <Link className={field} href="/dashboard/bookings">Manage bookings</Link>
      <Link className={field} href={`/dashboard/website/preview/${encodeURIComponent(id)}`}>Open private ordering preview</Link>
    </div>
    <p className="text-sm text-slate-600">In the private preview, choose Explore website designs to test the menu, cart, and checkout without placing an order.</p>
  </Panel>;
}

function Products({ client, generation, write, locations, save, busy }: Editing) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ page: String(page), ...(search && { search }) }).toString();
  const load = useCallback((signal: AbortSignal) => client<Page<Product>>(`/products?${query}`, "get", undefined, signal), [client, query]);
  const result = useRequest(useCallback((signal) => { void generation; return load(signal); }, [load, generation]));
  return <Panel title="Products">
    <label className={label}>Search offerings <input className={field} maxLength={100} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
    <LoadState result={result} />
    {result?.value?.items.map((item) => <details key={item.offering} className="rounded border border-slate-200 p-3">
      <summary className="cursor-pointer font-semibold">{item.name} · {item.commerce?.active ? "Active" : item.commerce ? "Inactive" : "Unconfigured"}</summary>
      <p className="my-2 text-sm capitalize">{friendly(item.type)} · {item.status}</p>
      {item.ordering_readiness && <p className="mb-2 text-sm font-medium">{orderingReadiness[item.ordering_readiness]}</p>}
      <p className="mb-2 text-sm">Active variants {item.commerce?.variants.filter((variant) => variant.active).length ?? 0}
        {" · "}Active branch assignments {item.commerce?.locations.filter((branch) => branch.active).length ?? 0}</p>
      {write ? <ProductEditor item={item} client={client} save={save} busy={busy} locations={locations} /> :
        <ul className="text-sm">{item.commerce?.variants.map((variant) => <li key={variant.public_id}>{variant.name} · {variant.sku ?? "No SKU"}</li>)}</ul>}
    </details>)}
    <Pagination current={result?.value} setPage={setPage} />
  </Panel>;
}

function ProductEditor({ item, client, save, busy, locations }: Pick<Editing, "client" | "save" | "busy" | "locations"> & { item: Product }) {
  const config = item.commerce;
  const path = `/products/${item.offering}`;
  function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    void save(() => client(path, "put", { active: form.has("active"), minimum_quantity: number(form, "min"),
      maximum_quantity: number(form, "max"), preparation_minutes: optionalNumber(form, "prep"),
      allow_pickup: form.has("pickup"), allow_delivery: form.has("delivery") }));
  }
  return <div className="space-y-4">
    {!config?.active && !config?.variants.length && item.standard_price_minor != null && item.currency && (
      <form className="grid gap-3 rounded-lg border border-slate-200 p-3" onSubmit={(event) => {
        event.preventDefault();
        const tracking = text(new FormData(event.currentTarget), "tracking");
        if (tracking !== "tracked" && tracking !== "untracked") return;
        void save(() => client(path, "put", { prepare_standard_variant: true, track_inventory: tracking === "tracked" }));
      }}>
        <p className="font-semibold">Prepare from the existing menu price</p>
        <p className="text-sm">Standard variant · {minorPrice(item.standard_price_minor, item.currency)}.
          After preparation, choose fulfillment, activate the product and assign it to a branch.</p>
        <label className={label}>Inventory tracking
          <select className={field} name="tracking" defaultValue="" required>
            <option value="">Choose how to handle stock</option>
            <option value="tracked">Track stock by branch</option>
            <option value="untracked">Manage availability manually</option>
          </select>
        </label>
        <button className={button} disabled={busy}>Prepare standard variant</button>
      </form>
    )}
    <form key={config ? "configured" : "unconfigured"} className={grid} onSubmit={update}>
      <Input name="min" title="Minimum quantity" type="number" value={config?.minimum_quantity ?? 1} />
      <Input name="max" title="Maximum quantity" type="number" value={config?.maximum_quantity ?? 100} />
      <Input name="prep" title="Preparation minutes" type="number" value={config?.preparation_minutes ?? ""} optional />
      <Toggle name="active" title="Active commerce product" value={Boolean(config?.active)} />
      <Toggle name="pickup" title="Allow pickup" value={config?.allow_pickup ?? true} />
      <Toggle name="delivery" title="Allow delivery" value={config?.allow_delivery ?? false} />
      <div><button className={button} disabled={busy}>Save product</button></div>
    </form>
    {config && <>
      <h3 className="font-semibold">Variants</h3>
      {config.variants.map((variant) => <details key={variant.public_id} className="rounded border border-slate-200 p-2">
        <summary>{variant.name} · {variant.sku ?? variant.variant_key}</summary>
        <p className="my-2 text-sm">{variant.track_inventory
          ? `Tracked stock · ${variant.stock_balances ?? 0} branch balances`
          : "Availability managed manually"}</p>
        <VariantForm existing={variant} busy={busy} write={(key, data) => save(() => client(`${path}/variants/${key}`, "put", data))} />
      </details>)}
      <details className="rounded border border-slate-200 p-2"><summary>Add variant</summary>
        <VariantForm busy={busy} write={(key, data) => save(() => client(`${path}/variants/${key}`, "put", data))} />
      </details>
      <h3 className="font-semibold">Modifier groups</h3>
      {config.modifier_groups.map((group) => <details className="rounded border border-slate-200 p-2" key={group.group_key}>
        <summary>{group.name}</summary>
        <ModifierForm group={group} busy={busy} write={(key, data) => save(() => client(`${path}/modifiers/${key}`, "put", data))} />
      </details>)}
      <details className="rounded border border-slate-200 p-2"><summary>Add modifier group</summary>
        <ModifierForm busy={busy} write={(key, data) => save(() => client(`${path}/modifiers/${key}`, "put", data))} />
      </details>
      <h3 className="font-semibold">Branch availability</h3>
      {locations.filter((branch) => branch.id).map((branch) => {
        const assignment = config.locations.find((entry) => entry.location === branch.id);
        return <form className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-2" key={branch.location} onSubmit={(event) => {
          event.preventDefault(); const data = new FormData(event.currentTarget);
          void save(() => client(`${path}/locations/${branch.id}`, "put", {
            active: data.has("active"), allow_pickup: data.has("pickup"), allow_delivery: data.has("delivery"),
          }));
        }}>
          <strong className="text-sm">{branch.name}</strong>
          <Toggle name="active" title="Available" value={Boolean(assignment?.active)} />
          <Toggle name="pickup" title="Pickup" value={Boolean(assignment?.allow_pickup)} />
          <Toggle name="delivery" title="Delivery" value={Boolean(assignment?.allow_delivery)} />
          <button className={button} disabled={busy}>Save assignment</button>
        </form>;
      })}
    </>}
  </div>;
}

function VariantForm({ existing, write, busy }: { existing?: Variant; write: (key: string, data: object) => Promise<void>; busy: boolean }) {
  const [attributes, setAttributes] = useState(Object.entries(existing?.attributes ?? {}));
  return <form className={`mt-3 ${grid}`} onSubmit={(event) => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const key = existing?.variant_key ?? text(data, "key");
    void write(key, {
      name: text(data, "name"), sku: optional(data, "sku"), barcode: optional(data, "barcode"),
      price_minor: number(data, "price"), compare_at_minor: optionalNumber(data, "compare"),
      attributes: Object.fromEntries(attributes.filter(([name, value]) => name && value)),
      track_inventory: data.has("track"), active: data.has("active"), sort_order: number(data, "sort"),
    });
  }}>
    {!existing && <Input name="key" title="Stable variant key (use default for a simple product)" />}
    <Input name="name" title="Name" value={existing?.name} />
    <Input name="sku" title="SKU" value={existing?.sku ?? ""} optional />
    <Input name="barcode" title="Barcode" value={existing?.barcode ?? ""} optional />
    <Input name="price" title="Unit price in minor units" type="number" value={existing?.price_minor} />
    <Input name="compare" title="Compare-at price in minor units" type="number" value={existing?.compare_at_minor ?? ""} optional />
    <Input name="sort" title="Sort order" type="number" value={existing?.sort_order ?? 0} />
    <Toggle name="track" title="Track inventory" value={existing?.track_inventory ?? true} />
    <Toggle name="active" title="Active" value={existing?.active ?? true} />
    <div className="space-y-2 sm:col-span-2">
      {attributes.map(([name, value], index) => <div key={index} className="flex flex-wrap gap-2">
        <input aria-label="Attribute name" className={field} placeholder="size" value={name} onChange={(event) => setAttributes((prior) =>
          prior.map((row, i) => i === index ? [event.target.value, row[1]] : row))} />
        <input aria-label="Attribute value" className={field} placeholder="Small" value={value} onChange={(event) => setAttributes((prior) =>
          prior.map((row, i) => i === index ? [row[0], event.target.value] : row))} />
        <button type="button" className={field} onClick={() => setAttributes((prior) => prior.filter((_, i) => i !== index))}>Remove attribute</button>
      </div>)}
      {attributes.length < 20 && <button type="button" className={field} onClick={() => setAttributes((prior) => [...prior, ["", ""]])}>Add attribute</button>}
    </div>
    <div><button className={button} disabled={busy}>Save variant</button></div>
  </form>;
}

function ModifierForm({ group, write, busy }: {
  group?: ModifierGroup; write: (key: string, data: object) => Promise<void>; busy: boolean;
}) {
  const [options, setOptions] = useState<ModifierOption[]>(group?.options ?? []);
  return <form className={`mt-3 ${grid}`} onSubmit={(event) => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    void write(group?.group_key ?? text(data, "key"), {
      name: text(data, "name"), description: optional(data, "description"), active: data.has("active"),
      sort_order: number(data, "sort"), minimum_selections: number(data, "minimum"),
      maximum_selections: number(data, "maximum"), options,
    });
  }}>
    {!group && <Input name="key" title="Stable modifier group key" />}
    <Input name="name" title="Modifier group name" value={group?.name} />
    <Input name="description" title="Description" value={group?.description ?? ""} optional />
    <Input name="minimum" title="Minimum selections" type="number" value={group?.minimum_selections ?? 0} />
    <Input name="maximum" title="Maximum selections" type="number" value={group?.maximum_selections ?? 1} />
    <Input name="sort" title="Sort order" type="number" value={group?.sort_order ?? 0} />
    <Toggle name="active" title="Active group" value={group?.active ?? false} />
    <div className="space-y-2 sm:col-span-2">
      {options.map((option, index) => {
        const update = (changes: Partial<ModifierOption>) => setOptions((prior) =>
          prior.map((row, i) => i === index ? { ...row, ...changes } : row));
        return <fieldset className="grid gap-2 rounded border border-slate-200 p-2 sm:grid-cols-2" key={index}>
          <legend className="text-sm">Modifier option {index + 1}</legend>
          <label className={label}>Stable key <input className={field} required value={option.option_key}
            readOnly={Boolean(group?.options.some((entry) => entry.option_key === option.option_key))}
            onChange={(event) => update({ option_key: event.target.value })} /></label>
          <label className={label}>Name <input className={field} required value={option.name} onChange={(event) => update({ name: event.target.value })} /></label>
          <label className={label}>Additional price <input className={field} required min={0} type="number" value={option.price_minor}
            onChange={(event) => update({ price_minor: Number(event.target.value) })} /></label>
          <label className={label}>Sort order <input className={field} required min={0} type="number" value={option.sort_order}
            onChange={(event) => update({ sort_order: Number(event.target.value) })} /></label>
          <label className="text-sm"><input type="checkbox" checked={option.active} onChange={(event) => update({ active: event.target.checked })} /> Active option</label>
        </fieldset>;
      })}
      <button type="button" className={field} disabled={options.length >= 50} onClick={() =>
        setOptions((prior) => [...prior, { option_key: "", name: "", price_minor: 0, active: true, sort_order: prior.length }])}>Add option</button>
    </div>
    <div><button className={button} disabled={busy}>Save modifiers</button></div>
  </form>;
}

function InventoryPanel({ client, generation, write, locations, save, busy }: Editing) {
  const [branch, setBranch] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<Page<Movement>>();
  const [selected, setSelected] = useState("");
  const [lookup, setLookup] = useState("");
  const variantLoad = useCallback((signal: AbortSignal) => lookup
    ? client<Page<Product>>(`/products?configured=yes&search=${encodeURIComponent(lookup)}`, "get", undefined, signal)
    : Promise.resolve(null), [client, lookup]);
  const eligible = useRequest(variantLoad);
  const query = new URLSearchParams({ page: String(page), ...(branch && { location: branch }), ...(search && { search }) }).toString();
  const load = useCallback((signal: AbortSignal) => { void generation; return client<Page<Inventory>>(`/inventory?${query}`, "get", undefined, signal); }, [client, query, generation]);
  const result = useRequest(load);
  return <Panel title="Inventory">
    <div className={grid}><label className={label}>Branch <select className={field} value={branch} onChange={(event) => { setBranch(event.target.value); setPage(1); }}>
      <option value="">All branches</option>{locations.filter((entry) => entry.id).map((entry) => <option value={entry.id!} key={entry.location}>{entry.name}</option>)}
    </select></label>
    <label className={label}>Search variants <input className={field} maxLength={100} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label></div>
    <LoadState result={result} />
    {write && <details className="rounded border border-slate-200 p-3"><summary>Record opening stock</summary>
      <label className={`mt-2 ${label}`}>Find an offering <input type="search" className={field} maxLength={100} value={lookup} onChange={(event) => setLookup(event.target.value)} /></label>
      <Feedback error={eligible?.error ?? null} />
      <StockForm busy={busy} opening locations={locations} products={eligible?.value?.items ?? []} save={(location, variant, data, key) =>
        save(() => client(`/inventory/${location}/${variant}/adjustments`, "post", data, undefined, key))} />
    </details>}
    {result?.value?.items.map((row) => <details key={row.public_id} className="rounded border border-slate-200 p-3">
      <summary>{row.variant.name} · {locations.find((entry) => entry.id === row.location)?.name ?? row.location} · {row.available} available{row.low_stock && " · Low stock"}</summary>
      <p className="mt-2 text-sm">{row.on_hand} physical · {row.reserved} reserved · Revision {row.revision}</p>
      {write && <StockForm key={row.revision} busy={busy} row={row} locations={locations} save={(location, variant, data, key) =>
        save(() => client(`/inventory/${location}/${variant}/adjustments`, "post", data, undefined, key))} />}
      <button className={field} type="button" onClick={() => void save(async () => {
        setHistory(await client<Page<Movement>>(`/inventory/${row.public_id}/history`)); setSelected(row.public_id);
      })}>View stock history</button>
      {selected === row.public_id && <ul className="my-2 space-y-1 text-sm">{history?.items.map((movement) => <li key={movement.public_id}>
        {new Date(movement.created_at).toLocaleString()} · {movement.event} · {movement.on_hand_before} → {movement.on_hand_after} · {movement.reason}
      </li>)}</ul>}
    </details>)}
    <Pagination current={result?.value} setPage={setPage} />
  </Panel>;
}

function StockForm({ row, opening, locations, products = [], busy, save }: {
  row?: Inventory; opening?: boolean; locations: Branch[]; products?: Product[]; busy: boolean;
  save: (location: string, variant: string, data: object, key: string) => Promise<void>;
}) {
  const [operation, setOperation] = useState<{ fingerprint: string; key: string }>();
  return <form className={`my-3 ${grid}`} onSubmit={(event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const location = row?.location ?? text(form, "location");
    const variant = row?.variant.public_id ?? text(form, "variant");
    const data = { event: opening ? "opening" : text(form, "event"), quantity: number(form, "quantity"),
      expected_revision: row?.revision ?? 0, low_stock_threshold: number(form, "threshold"), reason: text(form, "reason") };
    const fingerprint = JSON.stringify([location, variant, data]);
    const key = operation?.fingerprint === fingerprint ? operation.key : crypto.randomUUID();
    setOperation({ fingerprint, key });
    void save(location, variant, data, key);
  }}>
    {opening ? <>
      <label className={label}>Branch <select className={field} name="location" required>
        <option value="">Select a branch</option>{locations.filter((entry) => entry.id).map((entry) => <option value={entry.id!} key={entry.location}>{entry.name}</option>)}
      </select></label>
      <label className={label}>Variant <select className={field} name="variant" required>
        <option value="">Select a tracked variant</option>
        {products.flatMap((product) => (product.commerce?.variants ?? []).filter((variant) => variant.track_inventory)
          .map((variant) => <option value={variant.public_id} key={variant.public_id}>{product.name} · {variant.name}</option>))}
      </select></label>
    </> : <label className={label}>Stock operation <select className={field} name="event">
      <option value="addition">Add units</option><option value="deduction">Deduct units</option><option value="adjustment">Set physical balance</option>
    </select></label>}
    <Input name="quantity" title="Quantity" type="number" />
    <Input name="threshold" title="Low-stock threshold" type="number" value={row?.low_stock_threshold ?? 0} />
    <Input name="reason" title="Reason" />
    <div><button className={button} disabled={busy}>Save stock operation</button></div>
  </form>;
}

function Orders({ client, generation, permissions, locations, save, busy }: Omit<Editing, "write"> & { permissions: Record<string, boolean> }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const [customer, setCustomer] = useState(false);
  const load = useCallback((signal: AbortSignal) => { void generation; return client<Page<Order>>(`/orders?page=${page}${query}`, "get", undefined, signal); }, [client, query, page, generation]);
  const result = useRequest(load);
  const detail = useRequest(useCallback((signal: AbortSignal) => {
    void generation;
    return selected ? client<Detail>(`/orders/${selected}${customer ? "/customer" : ""}`, "get", undefined, signal) : Promise.resolve(null);
  }, [client, selected, customer, generation]));
  return <Panel title="Orders">
    <form className={grid} onSubmit={(event) => {
      event.preventDefault(); const params = new URLSearchParams();
      for (const [key, value] of new FormData(event.currentTarget)) if (value) params.set(key, String(value));
      setQuery(params.size ? `&${params}` : ""); setPage(1);
    }}>
      <Input name="reference" title="Order reference" optional />
      <label className={label}>Branch <select className={field} name="location"><option value="">All branches</option>
        {locations.filter((entry) => entry.id).map((entry) => <option key={entry.location} value={entry.id!}>{entry.name}</option>)}
      </select></label>
      <label className={label}>Status <select className={field} name="status"><option value="">All statuses</option>
        {["pending_confirmation", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "completed", "cancelled", "rejected", "expired"].map((status) => <option key={status} value={status}>{friendly(status)}</option>)}
      </select></label>
      <label className={label}>Fulfillment <select className={field} name="fulfillment"><option value="">All methods</option><option value="dine_in">Dine-in</option><option>pickup</option><option>delivery</option></select></label>
      <div><button className={button}>Filter orders</button></div>
    </form>
    <LoadState result={result} />
    {result?.value?.items.map((item) => <button key={item.public_id} type="button" className={`${field} w-full text-left`} onClick={() => { setSelected(item.public_id); setCustomer(false); }}>
      <span className="break-all font-semibold">{item.public_id}</span> · {friendly(item.status)} · {friendly(item.fulfillment_type)}{item.location && ` · ${item.location}`}{item.snapshot?.scheduled_at && ` · ${scheduled(item.snapshot)}`} · {minorPrice(item.total_minor, item.currency)}
    </button>)}
    <Pagination current={result?.value} setPage={setPage} />
    {selected && <Feedback error={detail?.error ?? null} />}
    {detail?.value && <div className="space-y-3 rounded border border-slate-200 p-3">
      <h3 className="break-all font-semibold">Order {detail.value.public_id}</h3>
      <p className="capitalize">{statusLabel(detail.value.status, detail.value.fulfillment_type)} · {friendly(detail.value.fulfillment_type)} · {friendly(detail.value.payment_status ?? "not_collected")}</p>
      {detail.value.snapshot?.scheduled_at && <p>Scheduled for {scheduled(detail.value.snapshot)}</p>}
      {detail.value.snapshot?.delivery_review && detail.value.status === "pending_confirmation" && <p>Verify the delivery pin and confirm service at the quoted fee before confirming this order.</p>}
      <p className="font-semibold">Total {minorPrice(detail.value.total_minor, detail.value.currency)}</p>
      <ul className="text-sm">{detail.value.items.map((row, index) => <li key={index}>{row.quantity} × {row.snapshot.name} · {row.snapshot.variant}
        {row.snapshot.modifiers.length > 0 && ` · ${row.snapshot.modifiers.map((item) => item.option).join(", ")}`}</li>)}</ul>
      <p>Subtotal {minorPrice(detail.value.subtotal_minor, detail.value.currency)} · Discount {minorPrice(detail.value.discount_minor, detail.value.currency)} · Delivery {minorPrice(detail.value.delivery_fee_minor, detail.value.currency)}</p>
      <ol className="text-sm">{detail.value.history.map((entry, index) => <li key={index}>{new Date(entry.created_at).toLocaleString()} · {friendly(entry.to_status)}</li>)}</ol>
      {permissions.view_customers && <button type="button" className={field} onClick={() => setCustomer(!customer)}>{customer ? "Hide customer information" : "View customer information"}</button>}
      {customer && detail.value.customer && <p className="break-words text-sm">{detail.value.customer.name} · {detail.value.customer.phone} · {detail.value.customer.email}
        {detail.value.delivery_address && ` · ${detail.value.delivery_address.address}`}{detail.value.customer_note && ` · ${detail.value.customer_note}`}</p>}
      {customer && detail.value.delivery_address?.instructions && <p>{detail.value.delivery_address.instructions}</p>}
      {customer && detail.value.delivery_address?.latitude != null && detail.value.delivery_address.longitude != null &&
        <details><summary className="cursor-pointer">View confirmed delivery point</summary>
          <DeliveryMap center={[Number(detail.value.delivery_address.latitude), Number(detail.value.delivery_address.longitude)]} viewOnly />
        </details>}
      {permissions.manage_orders && <div className="flex flex-wrap gap-2">{detail.value.allowed_transitions.map((status) =>
        <button key={status} className={button} disabled={busy} type="button" onClick={() => {
          if (window.confirm(`Move this order to ${friendly(status)}?`)) void save(() => client(`/orders/${selected}/transitions`, "post", { status }));
        }}>{statusLabel(status, detail.value!.fulfillment_type)}</button>)}</div>}
    </div>}
  </Panel>;
}

function Promotions({ zones, client, generation, locations, write, save, busy }: Editing & { zones?: boolean }) {
  const endpoint = zones ? "/delivery-zones" : "/discounts";
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<{ code: string; page: number }>();
  const loadHistory = useCallback((signal: AbortSignal) => history
    ? client<Page<{ public_id: string; order: string; status: string; discount_minor: number; currency: Currency }>>(
      `/discounts/${encodeURIComponent(history.code)}/history?page=${history.page}`, "get", undefined, signal)
    : Promise.resolve(null), [client, history]);
  const redemption = useRequest(loadHistory);
  const load = useCallback((signal: AbortSignal) => { void generation; return client<Page<Promotion>>(`${endpoint}?page=${page}`, "get", undefined, signal); }, [client, endpoint, page, generation]);
  const result = useRequest(load);
  function editor(entry?: Promotion) {
    return <form className={`mt-2 ${grid}`} onSubmit={(event) => {
      event.preventDefault(); const data = new FormData(event.currentTarget);
      const common = { name: text(data, "name"), active: data.has("active") };
      if (zones) {
        const radius = optionalNumber(data, "radius");
        const location = entry?.location ?? text(data, "location"); const key = entry?.zone_key ?? text(data, "key");
        void save(() => client(`/locations/${location}/zones/${encodeURIComponent(key)}`, "put", {
          ...common, description: optional(data, "description"),
          restaurant_circle: radius === null ? null : { latitude: optionalNumber(data, "latitude"), longitude: optionalNumber(data, "longitude"), radius_km: radius },
          restaurant_manual_review: data.has("restaurant_manual_review"),
          delivery_fee_minor: number(data, "fee"),
          minimum_order_minor: number(data, "minimum"), free_delivery_above_minor: optionalNumber(data, "free"),
          estimated_min_minutes: optionalNumber(data, "estimateMinimum"), estimated_max_minutes: optionalNumber(data, "estimateMaximum"),
        }));
      } else {
        const key = entry?.code ?? text(data, "key"); const kind = text(data, "kind");
        void save(() => client(`/discounts/${encodeURIComponent(key)}`, "put", {
          ...common, kind, percentage_bps: kind === "percentage" ? optionalNumber(data, "bps") : null,
          amount_minor: kind === "fixed" ? optionalNumber(data, "amount") : null,
          minimum_subtotal_minor: number(data, "minimum"), maximum_discount_minor: optionalNumber(data, "discountMaximum"),
          maximum_redemptions: optionalNumber(data, "usage"), maximum_per_customer: optionalNumber(data, "customerUsage"),
          starts_at: optional(data, "starts"), ends_at: optional(data, "ends"),
        }));
      }
    }}>
      {!entry && <Input name="key" title={zones ? "Zone key" : "Discount code"} />}
      <Input name="name" title="Name" value={entry?.name} />
      {zones ? <>
        {!entry && <label className={label}>Branch <select className={field} name="location" required>
          <option value="">Select a branch</option>{locations.filter((branch) => branch.id).map((branch) =>
            <option key={branch.location} value={branch.id!}>{branch.name}</option>)}</select></label>}
        <Input name="description" title="Zone description" value={String(entry?.description ?? "")} optional />
        <label className={label}>Coverage center latitude<input className={field} type="number" step="any" min={-90} max={90} name="latitude"
          defaultValue={String((entry?.restaurant_circle as { latitude?: number } | null)?.latitude ?? "")} /></label>
        <label className={label}>Coverage center longitude<input className={field} type="number" step="any" min={-180} max={180} name="longitude"
          defaultValue={String((entry?.restaurant_circle as { longitude?: number } | null)?.longitude ?? "")} /></label>
        <label className={label}>Coverage radius (km)<input className={field} type="number" step="any" min={0.1} max={200} name="radius"
          defaultValue={String((entry?.restaurant_circle as { radius_km?: number } | null)?.radius_km ?? "")} /></label>
        <Toggle name="restaurant_manual_review" title="Use this zone and fee when staff must manually verify delivery" value={Boolean(entry?.restaurant_manual_review)} />
        <Input name="fee" title="Delivery fee in minor units" type="number" value={String(entry?.delivery_fee_minor ?? "")} />
        <Input name="free" title="Free delivery threshold" type="number" value={String(entry?.free_delivery_above_minor ?? "")} optional />
        <Input name="estimateMinimum" title="Minimum delivery minutes" type="number" value={String(entry?.estimated_min_minutes ?? "")} optional />
        <Input name="estimateMaximum" title="Maximum delivery minutes" type="number" value={String(entry?.estimated_max_minutes ?? "")} optional />
      </> : <>
        <label className={label}>Discount type <select className={field} name="kind" defaultValue={String(entry?.kind ?? "fixed")}>
          <option value="fixed">Fixed amount</option><option value="percentage">Percentage</option>
        </select></label>
        <Input name="amount" title="Fixed discount in minor units" type="number" value={String(entry?.amount_minor ?? "")} optional />
        <Input name="bps" title="Percentage basis points" type="number" value={String(entry?.percentage_bps ?? "")} optional />
        <Input name="discountMaximum" title="Maximum discount in minor units" type="number" value={String(entry?.maximum_discount_minor ?? "")} optional />
        <Input name="usage" title="Global redemption limit" type="number" value={String(entry?.maximum_redemptions ?? "")} optional />
        <Input name="customerUsage" title="Per-customer redemption limit" type="number" value={String(entry?.maximum_per_customer ?? "")} optional />
        <Input name="starts" title="Start time with offset" value={String(entry?.starts_at ?? "").replace(/\.\d+Z$/, "+00:00")} optional />
        <Input name="ends" title="End time with offset" value={String(entry?.ends_at ?? "").replace(/\.\d+Z$/, "+00:00")} optional />
      </>}
      <Input name="minimum" title="Minimum subtotal in minor units" type="number" value={String(entry?.minimum_order_minor ?? entry?.minimum_subtotal_minor ?? 0)} />
      <Toggle name="active" title="Active" value={entry?.active ?? false} />
      <div><button className={button} disabled={busy}>Save {zones ? "zone" : "discount"}</button></div>
    </form>;
  }

  return <Panel title={zones ? "Delivery zones" : "Discounts"}>
    <LoadState result={result} />
    {write && <details className="rounded border border-slate-200 p-3"><summary>Add {zones ? "zone" : "discount"}</summary>{editor()}</details>}
    {result?.value?.items.map((entry) => <details key={entry.public_id} className="rounded border border-slate-200 p-3">
      <summary>{entry.name} · {entry.code ?? entry.zone_key} · {entry.active ? "Active" : "Inactive"}</summary>
      {write && editor(entry)}
      {entry.code && <div className="mt-2 space-y-2">
        <button className={field} type="button" onClick={() => setHistory({ code: entry.code!, page: 1 })}>Redemption history</button>
        {history?.code === entry.code && <>
          <Feedback error={redemption?.error ?? null} />
          {redemption?.value?.total === 0 && <p>No redemptions recorded.</p>}
          <ul className="text-sm">{redemption?.value?.items.map((row) => <li key={row.public_id} className="break-all">
            {row.order} · {friendly(row.status)} · {minorPrice(row.discount_minor, row.currency)}
          </li>)}</ul>
          <Pagination current={redemption?.value ?? undefined} setPage={(page) => setHistory((prior) => prior && { ...prior, page })} />
        </>}
      </div>}
    </details>)}
    <Pagination current={result?.value} setPage={setPage} />
  </Panel>;
}

function Customers({ client }: { client: Api }) {
  const [lookup, setLookup] = useState<{ phone: string; page: number }>();
  const load = useCallback((signal: AbortSignal) =>
    lookup ? client<Page<Detail>>("/customers/search", "post", lookup, signal) : Promise.resolve(null),
  [client, lookup]);
  const result = useRequest(load);
  return <Panel title="Customers">
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault();
      setLookup({ phone: text(new FormData(event.currentTarget), "phone"), page: 1 });
    }}>
      <Input name="phone" type="tel" title="Customer phone with country code" />
      <button className={button}>Find customer orders</button>
    </form>
    <Feedback error={result?.error ?? null} />
    {lookup && !result && <p role="status">Looking up orders…</p>}
    {result?.value?.total === 0 && <p>No customer orders found.</p>}
    {result?.value?.items.map((order) => <div className="rounded border border-slate-200 p-3 text-sm" key={order.public_id}>
      <p className="font-semibold">{order.customer?.name} · {order.customer?.phone}</p>
      <p className="break-all">{order.public_id} · {friendly(order.status)} · {minorPrice(order.total_minor, order.currency)}</p>
    </div>)}
    <Pagination current={result?.value ?? undefined} setPage={(page) => setLookup((prior) => prior && { ...prior, page })} />
  </Panel>;
}

function SettingsPanel({ client, initial, save, busy }: { client: Api; initial: Setup; save: Editing["save"]; busy: boolean }) {
  const [data, setData] = useState(initial);
  const setup = data.settings;
  return <Panel title="Commerce settings">
    <p>Ordering is {setup.enabled ? "enabled" : "disabled"} · {setup.currency}</p>
    <p className="text-sm">A platform administrator controls public ordering activation. You can turn off ordering here if it is active.</p>
    {!data.email_delivery_enabled && <p className="text-sm">Platform email delivery is off. You can save notification preferences.</p>}
    {data.permissions.configure && <form className={grid} onSubmit={(event) => {
      event.preventDefault(); const form = new FormData(event.currentTarget);
      void save(async () => setData(await client<Setup>("/configuration", "put", {
        enabled: form.has("enabled"), manual_confirmation: form.has("manual_confirmation"),
        allow_pickup: form.has("allow_pickup"), allow_delivery: form.has("allow_delivery"),
        restaurant_dine_in: form.has("restaurant_dine_in"),
        email_notifications: form.has("email_notifications"), notify_owner: form.has("notify_owner"),
        pending_minutes: number(form, "pending"), minimum_order_minor: number(form, "minimum"),
      })));
    }}>
      {setup.enabled && <Toggle name="enabled" title="Keep public ordering enabled" value={true} />}
      <Toggle name="manual_confirmation" title="Confirm orders manually" value={setup.manual_confirmation} />
      <Toggle name="restaurant_dine_in" title="Enable scheduled dine-in orders" value={Boolean(setup.restaurant_dine_in)} />
      <Toggle name="allow_pickup" title="Enable pickup" value={setup.allow_pickup} />
      <Toggle name="allow_delivery" title="Enable delivery" value={setup.allow_delivery} />
      <Toggle name="email_notifications" title="Enable order email" value={setup.email_notifications} />
      <Toggle name="notify_owner" title="Email the owner about new orders" value={setup.notify_owner} />
      <Input name="pending" title="Pending order expiration in minutes" type="number" value={setup.pending_minutes} />
      <Input name="minimum" title="Minimum order in minor units" type="number" value={setup.minimum_order_minor} />
      <div><button className={button} disabled={busy}>Save settings</button></div>
    </form>}
    {data.permissions.manage_permissions && data.configured && <PermissionForm client={client} save={save} busy={busy} />}
  </Panel>;
}

function PermissionForm({ client, save, busy }: { client: Api; save: Editing["save"]; busy: boolean }) {
  type Member = { id: number; name: string; role: string; active: boolean; level: "read_only" | "manager" | null; view_customers: boolean };
  const [generation, setGeneration] = useState(0);
  const [selection, setSelection] = useState("");
  const load = useCallback((signal: AbortSignal) => {
    void generation;
    return client<{ members: Member[] }>("/permissions", "get", undefined, signal);
  }, [client, generation]);
  const team = useRequest(load);
  const member = team?.value?.members.find((entry) => String(entry.id) === selection);
  return <form className={grid} onSubmit={(event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const level = optional(form, "level");
    void save(async () => {
      await client("/permissions", "put", { member_id: number(form, "member_id"), level,
        view_customers: level === "manager" && form.has("view_customers") });
      setGeneration((value) => value + 1);
    });
  }}>
    <h3 className="font-semibold sm:col-span-2">Commerce access</h3>
    <Feedback error={team?.error ?? null} />
    <label className={label}>Member <select className={field} name="member_id" required value={selection} onChange={(event) => setSelection(event.target.value)}>
      <option value="">Select member</option>
      {team?.value?.members.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.level ? friendly(entry.level) : entry.role}{entry.active ? "" : " · Inactive"}</option>)}</select></label>
    {member && <div className="contents" key={`${member.id}-${generation}`}>
      <label className={label}>Grant <select className={field} name="level" defaultValue={member.level ?? ""}>
        <option value="">Revoke delegated access</option><option value="read_only" disabled={!member.active}>Read only</option>
        <option value="manager" disabled={!member.active}>Manager</option></select></label>
      <Toggle name="view_customers" title="Allow manager to view private customer details" value={member.view_customers} />
      <div><button className={button} disabled={busy}>Save access</button></div>
    </div>}
  </form>;
}

function Analytics({ client, overview }: { client: Api; overview?: boolean }) {
  const [dates, setDates] = useState("");
  const load = useCallback((signal: AbortSignal) => client<Metrics>(`/analytics${dates}`, "get", undefined, signal), [client, dates]);
  const result = useRequest(load);
  const data = result?.value;
  return <Panel title={overview ? "Overview" : "Analytics"}>
    {!overview && <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault(); const form = new FormData(event.currentTarget);
      setDates(`?${new URLSearchParams({ from: text(form, "from"), to: text(form, "to") })}`);
    }}><Input name="from" title="From" type="date" /><Input name="to" title="To" type="date" /><button className={button}>Apply dates</button></form>}
    <Feedback error={result?.error ?? null} />
    {!data && !result?.error && <p role="status">Loading metrics…</p>}
    {data && <>
      <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[["Placed orders", data.placed_orders], ["Pending orders", data.statuses.pending_confirmation ?? 0],
          ["Preparing", data.statuses.preparing ?? 0], ["Completed orders", data.completed_orders],
          ["Confirmed", data.statuses.confirmed ?? 0], ["Cancelled", data.statuses.cancelled ?? 0],
          ["Low-stock balances", data.low_stock_variants], ["Discounted orders", data.discounted_orders]].map(([name, value]) =>
          <div className="rounded border border-slate-200 p-3" key={name}><dt className="text-sm">{name}</dt><dd className="text-lg font-semibold">{value}</dd></div>)}
      </dl>
      {data.completed_value.map((entry) => <p key={entry.currency}>Completed-order value {minorPrice(Number(entry.value_minor), entry.currency)} · Average {minorPrice(Number(entry.average_minor), entry.currency)}</p>)}
      {overview && data.recent_orders.length > 0 && <>
        <h3 className="font-semibold">Recent orders</h3>
        <ul className="space-y-1 text-sm">{data.recent_orders.map((order) => <li key={order.public_id} className="break-all">
          {order.public_id} · {friendly(order.status)} · {minorPrice(order.total_minor, order.currency)}
        </li>)}</ul>
      </>}
      {!overview && <>
        <p>Cancelled or rejected {(data.cancelled_or_rejected_basis_points / 100).toFixed(2)}%</p>
        <p>Pickup {data.fulfillment.pickup ?? 0} · Delivery {data.fulfillment.delivery ?? 0}</p>
        <h3 className="font-semibold">Branches</h3><ul>{data.branches.map((entry) => <li key={entry.location}>{entry.name} · {entry.orders} orders</li>)}</ul>
        <h3 className="font-semibold">Popular products</h3><ul>{data.popular_products.map((entry) => <li key={entry.offering}>{entry.product} · {entry.quantity} units</li>)}</ul>
        <h3 className="font-semibold">Popular variants</h3><ul>{data.popular_variants.map((entry) => <li key={entry.variant}>{entry.product} · {entry.variant_name} · {entry.quantity} units</li>)}</ul>
      </>}
    </>}
  </Panel>;
}

function Input({ name, title, type = "text", value, optional: allowEmpty }: { name: string; title: string; type?: string; value?: string | number; optional?: boolean }) {
  return <label className={label}>{title}<input name={name} type={type} className={field} defaultValue={value} required={!allowEmpty}
    min={type === "number" ? 0 : undefined} step={type === "number" ? 1 : undefined} /></label>;
}

function Toggle({ name, title, value }: { name: string; title: ReactNode; value: boolean }) {
  return <label className="inline-flex items-center gap-2 text-sm"><input name={name} type="checkbox" defaultChecked={value} />{title}</label>;
}

function LoadState({ result }: { result?: { value?: { total: number }; error?: string } }) {
  if (result?.error) return <Feedback error={result.error} />;
  if (!result?.value) return <p role="status">Loading records…</p>;
  return result.value.total ? null : <p className="text-sm">No matching records.</p>;
}

function Pagination({ current, setPage }: { current?: { page: number; last_page: number }; setPage: (value: number) => void }) {
  return current && current.last_page > 1 ? <div className="flex flex-wrap items-center gap-2">
    <button className={field} type="button" disabled={current.page <= 1} onClick={() => setPage(current.page - 1)}>Previous</button>
    <span className="text-sm">Page {current.page} of {current.last_page}</span>
    <button className={field} type="button" disabled={current.page >= current.last_page} onClick={() => setPage(current.page + 1)}>Next</button>
  </div> : null;
}
