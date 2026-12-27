"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { booking, envelope, instant, localDate, requestKey, slotList, type Booking, type Configuration } from "./contract";

const input = "w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base";
const secondary = "rounded-md border border-slate-400 px-3 py-2 font-semibold disabled:opacity-50";

async function call<T extends z.ZodType>(contract: T, body: object, key?: string): Promise<z.output<T>> {
  const response = await fetch("/_vizo-booking-api", {
    method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json", ...(key ? { "Idempotency-Key": key } : {}) },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "The booking request could not be completed.");
  return envelope(contract, result);
}

function clock(value: string, zone: string) {
  return new Intl.DateTimeFormat(undefined, { timeStyle: "short", timeZone: zone, timeZoneName: undefined }).format(new Date(value));
}

function quotedPrice(service: Configuration["services"][number]) {
  const { pricing_type, currency, price, price_min, price_max } = service.pricing;
  if (pricing_type === "free") return "Free";
  if (pricing_type === "contact") return "Contact the business for pricing";
  if (pricing_type === "range" && currency && price_min && price_max) return `${currency} ${price_min}–${price_max}`;
  if (currency && price) return `${pricing_type === "from" ? "From " : ""}${currency} ${price}`;
  return null;
}

export function BookingFlow({ config, brand, foreground, initialOffering }: {
  config: Configuration; brand: string; foreground: string; initialOffering?: string;
}) {
  const initial = config.services.find((service) => service.offering === initialOffering);
  const [location, setLocation] = useState(initial?.location.id ?? config.services[0]?.location.id ?? "");
  const [serviceId, setServiceId] = useState(initial?.id ?? config.services[0]?.id ?? "");
  const [party, setParty] = useState(initial?.min_party ?? config.services[0]?.min_party ?? 1);
  const [staff, setStaff] = useState("");
  const [today] = useState(() => Date.now());
  const minDay = localDate(new Date(today), config.timezone);
  const [day, setDay] = useState(minDay);
  const [slots, setSlots] = useState<string[]>([]);
  const [selected, setSelected] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "", note: "", notify: false });
  const [step, setStep] = useState<"search" | "slot" | "contact" | "review">("search");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Booking | null>(null);
  const [key, setKey] = useState<string>();
  const [manage, setManage] = useState(false);
  const [reference, setReference] = useState("");
  const [token, setToken] = useState("");
  const [manageDay, setManageDay] = useState(day);
  const [manageSlots, setManageSlots] = useState<string[]>([]);
  const [replace, setReplace] = useState("");
  const service = config.services.find((entry) => entry.id === serviceId);
  const locations = Array.from(new Map(config.services.map((entry) => [entry.location.id, entry.location])).values());
  const primary = "rounded-md px-4 py-2 font-semibold disabled:opacity-50";
  const tint = { backgroundColor: brand, color: foreground };
  const maxDay = localDate(new Date(today + config.horizon * 86400000), config.timezone);

  function choose(id: string) {
    const next = config.services.find((entry) => entry.id === id);
    setServiceId(id);
    setParty(next?.min_party ?? 1);
    setStaff("");
    setKey(undefined);
  }

  async function perform(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  function search(event: FormEvent) {
    event.preventDefault();
    void perform(async () => {
      const result = await call(slotList, { action: "slots", service: serviceId, date: day, party_size: party, staff: staff || null });
      setSlots(result.slots);
      setSelected("");
      setStep("slot");
    });
  }

  function submit() {
    void perform(async () => {
      const idempotency = key ?? requestKey();
      setKey(idempotency);
      const result = await call(booking, {
        action: "submit", service: serviceId, starts_at: instant(selected), party_size: party,
        staff: staff || null, customer: { ...customer, email: customer.email || null, note: customer.note || null },
      }, idempotency);
      setReceipt(result);
      setReference(result.id);
      setToken(result.management_token ?? "");
    });
  }

  async function manageBooking(operation: "view" | "cancel" | "reschedule") {
    const result = await call(booking, { action: "manage", operation, reference, token,
      ...(operation === "reschedule" ? { starts_at: instant(replace) } : {}) });
    setReceipt(result);
    setManageSlots([]);
    setReplace("");
  }

  return <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 text-slate-900 sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{manage ? "Manage booking" : service?.mode === "table" ? "Reserve a table" : "Book an appointment"}</h1>
      {!receipt && <button className={secondary} onClick={() => { setManage(!manage); setError(""); }}>
        {manage ? "Create booking" : "Manage a booking"}
      </button>}
    </div>
    {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-red-900">{error}</p>}
    {busy && <p role="status">Working…</p>}

    {receipt ? <>
      <p role="status" className="text-lg font-semibold">
        {{ pending_confirmation: "Awaiting confirmation", confirmed: "Booking confirmed", cancelled: "Booking cancelled",
          rejected: "Booking rejected", expired: "Booking request expired", checked_in: "Checked in", in_progress: "In progress",
          completed: "Booking completed", no_show: "No-show recorded" }[receipt.status]}
      </p>
      <p>{receipt.details.service} · {receipt.details.location} · {localDate(receipt.starts_at, receipt.details.timezone)} at {clock(receipt.starts_at, receipt.details.timezone)}</p>
      {receipt.status === "confirmed" && receipt.details.confirmation && <p>{receipt.details.confirmation}</p>}
      {receipt.whatsapp_url &&
        /^https:\/\/wa\.me\/[1-9][0-9]{7,14}\?text=/.test(receipt.whatsapp_url) &&
        ["confirmed", "pending_confirmation"].includes(receipt.status) && (

        <div className="space-y-2 py-2">

          <a
            href={receipt.whatsapp_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#128c7e] px-5 py-3 text-center text-sm font-semibold text-white"
          >
            Send booking on WhatsApp
          </a>

          <p className="text-center text-xs text-slate-500">
            Your booking is already saved. Open WhatsApp and press Send to notify the business.
          </p>

        </div>
      )}

      <p>Reference <strong>{receipt.id}</strong></p>
      {token && <label className="grid gap-1 text-sm">Management code
        <input readOnly className={input} value={token} onFocus={(event) => event.target.select()} />
        <span>Save this code and the reference to manage your booking later.</span>
      </label>}
      {["confirmed", "pending_confirmation"].includes(receipt.status) && <>
        {receipt.details.cancel && <button className={secondary} disabled={busy}
          onClick={() => { if (window.confirm("Cancel this booking?")) void perform(() => manageBooking("cancel")); }}>Cancel booking</button>}
        {receipt.details.reschedule && receipt.service_id && <div className="space-y-2">
          <label className="grid gap-1">New date<input type="date" className={input} min={minDay} max={maxDay}
            value={manageDay} onChange={(event) => { setManageDay(event.target.value); setManageSlots([]); setReplace(""); }} /></label>
          <button className={secondary} disabled={busy || !manageDay} onClick={() => void perform(async () => {
            const result = await call(slotList, { action: "slots", service: receipt.service_id, date: manageDay, party_size: receipt.party_size });
            setManageSlots(result.slots);
            if (!result.slots.length) setError("No times are available on this date.");
          })}>Find another time</button>
          {manageSlots.length > 0 && <label className="grid gap-1">New time<select className={input} value={replace} onChange={(event) => setReplace(event.target.value)}>
            <option value="">Select a time</option>{manageSlots.map((slot) => <option value={slot} key={slot}>{clock(slot, config.timezone)}</option>)}
          </select></label>}
          {replace && <button className={primary} style={tint} disabled={busy} onClick={() => void perform(() => manageBooking("reschedule"))}>Confirm new time</button>}
        </div>}
      </>}
      <button className={secondary} onClick={() => { setReceipt(null); setKey(undefined); setToken(""); setStep("search"); setManage(false); }}>Done</button>
    </> : manage ? <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void perform(() => manageBooking("view")); }}>
      <label className="grid gap-1">Booking reference<input className={input} value={reference} required maxLength={26} onChange={(event) => setReference(event.target.value.trim())} /></label>
      <label className="grid gap-1">Management code<input className={input} type="password" autoComplete="off" required maxLength={64}
        value={token} onChange={(event) => setToken(event.target.value.trim())} /></label>
      <button className={primary} style={tint} disabled={busy}>View booking</button>
    </form> : step === "search" ? <form className="space-y-3" onSubmit={search}>
      <label className="grid gap-1">Location<select aria-label="Location" className={input} value={location} onChange={(event) => {
        const id = event.target.value;
        setLocation(id); choose(config.services.find((entry) => entry.location.id === id)?.id ?? "");
      }}>{locations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="grid gap-1">Service<select aria-label="Service" className={input} value={serviceId} onChange={(event) => choose(event.target.value)}>
        {config.services.filter((entry) => entry.location.id === location).map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.duration} min</option>)}
      </select></label>
      {service && <>
        {quotedPrice(service) && <p className="text-sm">{quotedPrice(service)}</p>}
        {service.instructions && <p className="text-sm">{service.instructions}</p>}
        {service.staff.length > 0 && <label className="grid gap-1">Staff member<select aria-label="Staff member" className={input} value={staff} onChange={(event) => setStaff(event.target.value)}>
          <option value="">Any available staff member</option>{service.staff.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select></label>}
        {service.max_party > service.min_party && <label className="grid gap-1">Party size
          <input type="number" className={input} required min={service.min_party} max={service.max_party} value={party} onChange={(event) => setParty(event.target.valueAsNumber)} />
        </label>}
      </>}
      <label className="grid gap-1">Date<input className={input} type="date" required min={minDay} max={maxDay}
        value={day} onChange={(event) => setDay(event.target.value)} /></label>
      <button className={primary} style={tint} disabled={busy || !serviceId}>Find available times</button>
    </form> : step === "slot" ? <>
      <p>{day} · {config.timezone}</p>
      {slots.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {slots.map((slot) => <button key={slot} className={secondary} disabled={busy} onClick={() => { setSelected(slot); setKey(undefined); setStep("contact"); }}>
          {clock(slot, config.timezone)}
        </button>)}
      </div> : <p>No times are available on this date.</p>}
      <button className={secondary} onClick={() => setStep("search")}>Change search</button>
    </> : step === "contact" ? <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); setKey(undefined); setStep("review"); }}>
      <label className="grid gap-1">Name<input className={input} autoComplete="name" required maxLength={100} value={customer.name}
        onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label>
      <label className="grid gap-1">Phone<input className={input} type="tel" autoComplete="tel" required maxLength={26} value={customer.phone}
        onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></label>
      <label className="grid gap-1">Email<input className={input} type="email" autoComplete="email" required={config.email_required || customer.notify}
        maxLength={180} value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></label>
      <label className="grid gap-1">Booking note (optional)<textarea className={input} maxLength={250} value={customer.note}
        onChange={(event) => setCustomer({ ...customer, note: event.target.value })} placeholder="Include booking details only. Omit medical or other sensitive information." /></label>
      {config.email_configured && <label className="flex items-center gap-2"><input type="checkbox" checked={customer.notify}
        onChange={(event) => setCustomer({ ...customer, notify: event.target.checked })} />Email me about this booking</label>}
      <div className="flex gap-2"><button type="button" className={secondary} onClick={() => setStep("slot")}>Back</button>
        <button className={primary} style={tint}>Review booking</button></div>
    </form> : <>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <dt>Service</dt><dd>{service?.name}</dd><dt>Location</dt><dd>{service?.location.name}</dd>
        <dt>Date and time</dt><dd>{day} at {clock(selected, config.timezone)} · {config.timezone}</dd>
        <dt>Party size</dt><dd>{party}</dd><dt>Name</dt><dd>{customer.name}</dd><dt>Phone</dt><dd>{customer.phone}</dd>
      </dl>
      <div className="flex flex-wrap gap-2">
        <button className={secondary} disabled={busy} onClick={() => setStep("contact")}>Back</button>
        <button className={secondary} disabled={busy} onClick={() => setStep("search")}>Change time</button>
        <button className={primary} style={tint} disabled={busy} onClick={submit}>Submit booking</button>
      </div>
    </>}
  </section>;
}
