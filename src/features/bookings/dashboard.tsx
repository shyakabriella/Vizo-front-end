"use client";

import { useCallback, useState, type FormEvent } from "react";
import { z } from "zod";
import { api, getApiErrorMessage } from "@/lib/api";
import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import { Feedback, Panel, button, field, useRequest } from "@/features/vizo-sites/ui";
import { booking, bookingList, envelope, instant, localDate, overview, requestKey, schedule, slotList, status, type Booking } from "./contract";

type Setup = z.infer<typeof overview>;
type Client = <T extends z.ZodType>(contract: T, path: string, method?: "get" | "post" | "put" | "patch", data?: object, signal?: AbortSignal, key?: string) => Promise<z.output<T>>;
const label = "grid gap-1 text-sm font-medium";
const statuses = status.options;
const sections = ["Overview", "Calendar", "Bookings", "Services", "Staff and resources", "Availability", "Customers", "Settings"] as const;
const friendly = (value: string) => value.replaceAll("_", " ");
const nextActions: Record<string, string[]> = {
  pending_confirmation: ["confirmed", "rejected", "cancelled"],
  confirmed: ["checked_in", "cancelled", "no_show"],
  checked_in: ["in_progress", "cancelled"], in_progress: ["completed"],
};

function shift(date: string, days: number) {
  const utc = new Date(`${date}T00:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

function at(value: string, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, { timeStyle: "short", timeZone }).format(new Date(value));
}

async function safe(task: () => Promise<void>, setError: (value: string) => void, setBusy: (value: boolean) => void) {
  setError(""); setBusy(true);
  try { await task(); } catch (error) { setError(getApiErrorMessage(error, "The booking request could not be completed.")); }
  finally { setBusy(false); }
}

export function BookingsDashboard() {
  const { selectedBusinessId, isLoading } = useBusinessWorkspace();
  if (isLoading) return <p role="status">Loading businesses…</p>;
  return selectedBusinessId ? <Workspace key={selectedBusinessId} id={selectedBusinessId} /> : <p>Select a business to view bookings.</p>;
}

function Workspace({ id }: { id: string }) {
  const [section, setSection] = useState<(typeof sections)[number]>("Overview");
  const [setup, setSetup] = useState<Setup>();
  const client: Client = useCallback(async (contract, path, method = "get", data, signal, key) => {
    const response = await api.request({ method, url: `/businesses/${encodeURIComponent(id)}/bookings${path}`, data,
      signal, headers: key ? { "Idempotency-Key": key } : undefined });
    return envelope(contract, response.data);
  }, [id]);
  const load = useCallback((signal: AbortSignal) => client(overview, "/configuration", "get", undefined, signal), [client]);
  const result = useRequest(load);
  const data = setup ?? result?.value;
  if (!data) return <Panel title="Bookings">{result?.error ? <Feedback error={result.error} /> : <p role="status">Loading bookings…</p>}</Panel>;

  return <div className="min-w-0 space-y-4">
    <h1 className="text-2xl font-semibold">Bookings</h1>
    <nav aria-label="Booking sections" className="flex flex-wrap gap-2">
      {sections.filter((item) => data.can_configure || (data.can_manage && item === "Customers") || ["Overview", "Calendar", "Bookings"].includes(item)).map((item) =>
        <button key={item} className={section === item ? button : field} aria-current={section === item ? "page" : undefined} onClick={() => setSection(item)}>{item}</button>)}
    </nav>
    {section === "Overview" && <Panel title="Booking overview">
      {!data.enabled && <p>Bookings are disabled for this business.</p>}
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries({ today: "Today’s bookings", upcoming: "Upcoming confirmed", pending: "Pending requests", completed: "Completed", cancelled: "Cancelled", no_show: "No-shows" }).map(([key, title]) =>
          <div className="rounded border border-slate-200 p-3" key={key}><dt>{title}</dt><dd className="text-2xl font-semibold">{data.stats[key as keyof Setup["stats"]]}</dd></div>)}
      </dl>
      {data.can_manage && <p>{data.profiles.filter((entry) => entry.active && entry.kind === "staff").length} active staff · {data.profiles.filter((entry) => entry.active && entry.kind !== "staff").length} active resources</p>}
    </Panel>}
    {(section === "Calendar" || section === "Bookings") && <Directory key={section} calendar={section === "Calendar"} client={client} data={data} />}
    {section === "Customers" && <Customers client={client} data={data} />}
    {section === "Settings" && <Settings client={client} data={data} saved={setSetup} />}
    {section === "Staff and resources" && <Profiles client={client} data={data} saved={setSetup} />}
    {section === "Services" && <Services client={client} data={data} saved={setSetup} />}
    {section === "Availability" && <Availability client={client} data={data} />}
  </div>;
}

function Directory({ client, data, calendar }: { client: Client; data: Setup; calendar: boolean }) {
  const today = localDate(new Date(), data.timezone);
  const [anchor, setAnchor] = useState(today);
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [statusFilter, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [location, setLocation] = useState("");
  const [service, setService] = useState("");
  const [profile, setProfile] = useState("");
  const [contact, setContact] = useState("");
  const [contactFilter, setContactFilter] = useState("");
  const [page, setPage] = useState(1);
  const [generation, setGeneration] = useState(0);
  const [selected, setSelected] = useState("");
  const [manual, setManual] = useState(false);
  const monthStart = `${anchor.slice(0, 7)}-01`;
  const weekStart = shift(anchor, -((new Date(`${anchor}T00:00:00Z`).getUTCDay() + 6) % 7));
  const monthOffset = (new Date(`${monthStart}T00:00:00Z`).getUTCDay() + 6) % 7;
  const from = view === "month" ? shift(monthStart, -monthOffset) : view === "week" ? weekStart : anchor;
  const span = { day: 1, week: 7, month: 42 }[view];
  const query = new URLSearchParams({ page: String(page) });
  if (calendar) { query.set("from", from); query.set("to", shift(from, span - 1)); }
  if (!calendar && dateFrom) query.set("from", dateFrom);
  if (!calendar && dateTo) query.set("to", dateTo);
  if (statusFilter) query.set("status", statusFilter);
  if (location) query.set("location", location);
  if (service) query.set("service", service);
  if (profile) query.set("profile", profile);
  const url = `?${query}`;
  const load = useCallback(async (signal: AbortSignal) => ({
    rows: contactFilter
      ? await client(bookingList, "/search", "post", { ...Object.fromEntries(new URLSearchParams(url)), contact: contactFilter }, signal)
      : await client(bookingList, url, "get", undefined, signal),
    generation,
  }), [client, url, generation, contactFilter]);
  const result = useRequest(load);
  const rows = result?.value?.rows;
  function refresh() { setGeneration((current) => current + 1); }
  function navigate(direction: number) {
    setPage(1);
    if (view === "month") {
      const current = new Date(`${monthStart}T00:00:00Z`);
      current.setUTCMonth(current.getUTCMonth() + direction);
      setAnchor(current.toISOString().slice(0, 10));
    } else setAnchor(shift(anchor, direction * span));
  }

  return <Panel title={calendar ? "Calendar" : "All bookings"}>
    <div className="flex flex-wrap items-end gap-3">
      {calendar && <>
        <label className={label}>View<select className={field} value={view} onChange={(event) => {
          setView(event.target.value as typeof view); setPage(1);
        }}><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></select></label>
        <button className={field} onClick={() => navigate(-1)}>Previous</button>
        <button className={field} onClick={() => { setAnchor(today); setPage(1); }}>Today</button>
        <button className={field} onClick={() => navigate(1)}>Next</button>
        <label className={label}>Date<input className={field} type="date" value={anchor} onChange={(event) => {
          if (event.target.value) { setAnchor(event.target.value); setPage(1); }
        }} /></label>
      </>}
      {!calendar && <>
        <label className={label}>From date<input type="date" className={field} value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} /></label>
        <label className={label}>Through date<input type="date" className={field} min={dateFrom} value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} /></label>
      </>}
      <label className={label}>Status<select className={field} value={statusFilter} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
        <option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{friendly(item)}</option>)}
      </select></label>
      <label className={label}>Location<select className={field} value={location} onChange={(event) => { setLocation(event.target.value); setPage(1); }}>
        <option value="">All locations</option>{data.locations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {!!data.services.length && <label className={label}>Service<select className={field} value={service} onChange={(event) => { setService(event.target.value); setPage(1); }}>
        <option value="">All services</option>{data.services.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
      {!!data.profiles.length && <label className={label}>Staff or resource<select className={field} value={profile} onChange={(event) => { setProfile(event.target.value); setPage(1); }}>
        <option value="">All profiles</option>{data.profiles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
      {data.can_manage && <button className={button} disabled={!data.enabled} onClick={() => setManual(!manual)}>Manual booking</button>}
    </div>
    {!calendar && data.can_manage && <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); setContactFilter(contact.trim()); setPage(1); }}>
      <label className={label}>Exact customer email or phone<input className={field} value={contact} onChange={(event) => setContact(event.target.value)} /></label>
      <button className={field}>Search</button>
    </form>}
    {manual && <Manual client={client} data={data} success={() => { setManual(false); refresh(); }} />}
    {!result && <p role="status">Loading bookings…</p>}
    <Feedback error={result?.error ?? null} />
    {rows && <>
      {calendar && <div className={`grid gap-2 ${view !== "day" ? "sm:grid-cols-2 xl:grid-cols-7" : ""}`}>
        {Array.from({ length: span }, (_, offset) => shift(from, offset)).map((date) =>
          <section key={date} className="min-w-0 rounded border border-slate-200 p-2" aria-label={date}>
            <h3 className="text-sm font-semibold">{date}</h3>
            {rows.items.filter((item) => localDate(item.starts_at, data.timezone) === date).map((item) =>
              <Entry key={item.id} item={item} zone={data.timezone} open={setSelected} />)}
          </section>)}
      </div>}
      {!calendar && <ul className="space-y-2">{rows.items.map((item) => <li key={item.id}>
        <Entry item={item} zone={data.timezone} open={setSelected} showDate />
      </li>)}</ul>}
      {!rows.items.length && <p>No bookings match these filters.</p>}
      {rows.pages > 1 && <div className="flex items-center gap-2">
        <button className={field} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous page</button>
        <span>Page {page} of {rows.pages}</span>
        <button className={field} disabled={page >= rows.pages} onClick={() => setPage(page + 1)}>Next page</button>
      </div>}
    </>}
    {selected && <Details key={selected} id={selected} client={client} data={data} close={() => setSelected("")} refresh={refresh} />}
  </Panel>;
}

function Entry({ item, zone, open, showDate }: { item: Booking; zone: string; open: (id: string) => void; showDate?: boolean }) {
  return <button className="my-1 grid w-full gap-1 rounded border border-indigo-100 bg-indigo-50 p-2 text-left text-sm hover:bg-indigo-100"
    onClick={() => open(item.id)}>
    <strong>{showDate && `${localDate(item.starts_at, zone)} · `}{at(item.starts_at, zone)} · {item.details.service}</strong>
    <span>{item.customer?.name ?? "Anonymized customer"} · {item.details.duration} min</span>
    {item.profiles?.length ? <span>{item.profiles.map((entry) => entry.name).join(", ")}</span> : null}
    <span className="capitalize">{friendly(item.status)}</span>
  </button>;
}

function Details({ id, client, data, close, refresh }: { id: string; client: Client; data: Setup; close: () => void; refresh: () => void }) {
  const load = useCallback((signal: AbortSignal) => client(booking, `/${id}`, "get", undefined, signal), [client, id]);
  const result = useRequest(load);
  const [saved, setSaved] = useState<Booking>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState("");
  const item = saved ?? result?.value;
  const service = data.services.find((value) => value.id === item?.service_id);
  function mutate(action: string) {
    void safe(async () => {
      const updated = await client(booking, `/${id}`, "patch", { action, ...(action === "reschedule" ? { starts_at: instant(slot) } : {}) });
      const detail = await client(booking, `/${id}`);
      setSaved({ ...updated, history: detail.history, notifications: detail.notifications }); refresh();
    }, setError, setBusy);
  }
  return <Panel title="Booking details">
    <button className={field} onClick={close}>Close details</button>
    <Feedback error={error || result?.error || null} />
    {!item && !result?.error && <p role="status">Loading booking…</p>}
    {item && <>
      <p>{item.details.service} · {item.details.location} · {localDate(item.starts_at, data.timezone)} at {at(item.starts_at, data.timezone)}</p>
      <p className="capitalize">{friendly(item.status)}</p>
      {item.customer && <p>{item.customer.name} · {item.customer.phone}{item.customer.email ? ` · ${item.customer.email}` : ""}</p>}
      {item.customer?.note && <p>{item.customer.note}</p>}
      <ul className="space-y-1 text-sm">{item.history?.map((row, index) => <li key={index}>{row.created_at} · {friendly(row.event)}</li>)}</ul>
      {item.notifications?.length ? <ul className="space-y-1 text-sm">{item.notifications.map((row, index) =>
        <li key={index}>{row.channel} · {friendly(row.event)} · {row.status}</li>)}</ul> : null}
      {data.can_manage && <>
        <div className="flex flex-wrap gap-2">{(nextActions[item.status] ?? []).map((action) =>
          <button key={action} className={field} disabled={busy} onClick={() => mutate(action)}>{friendly(action)}</button>)}
          {!nextActions[item.status] && item.customer && <button className={field} disabled={busy} onClick={() => {
            if (window.confirm("Remove customer contact from this closed booking?")) mutate("anonymize");
          }}>Anonymize contact</button>}
        </div>
        {service && ["confirmed", "pending_confirmation"].includes(item.status) && <div className="flex flex-wrap items-end gap-2">
          <label className={label}>Reschedule date<input type="date" className={field} value={date} onChange={(event) => {
            setDate(event.target.value); setSlots([]); setSlot("");
          }} /></label>
          <button className={field} disabled={!date || busy} onClick={() => void safe(async () => {
            const query = new URLSearchParams({ service: service.id, date, party_size: String(item.party_size) });
            const available = await client(slotList, `/slots?${query}`);
            setSlots(available.slots);
            if (!available.slots.length) setError("No replacement time is available.");
          }, setError, setBusy)}>Find times</button>
          {slots.length > 0 && <label className={label}>Replacement time<select className={field} value={slot} onChange={(event) => setSlot(event.target.value)}>
            <option value="">Select time</option>{slots.map((time) => <option key={time} value={time}>{at(time, data.timezone)}</option>)}
          </select></label>}
          {slot && <button className={button} disabled={busy} onClick={() => mutate("reschedule")}>Reschedule</button>}
        </div>}
      </>}
    </>}
  </Panel>;
}

function Manual({ client, data, success }: { client: Client; data: Setup; success: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [service, setService] = useState("");
  const [day, setDay] = useState("");
  const [party, setParty] = useState(1);
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState("");
  const [key, setKey] = useState<string>();
  const reset = () => { setSlots([]); setSlot(""); setKey(undefined); };
  return <Panel title="Manual booking">
    <Feedback error={error || null} />
    <div className="flex flex-wrap items-end gap-2">
      <label className={label}>Booking service<select className={field} value={service} onChange={(event) => { setService(event.target.value); reset(); }}>
        <option value="">Select service</option>{data.services.filter((entry) => entry.active).map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {data.locations.find((location) => location.id === entry.location)?.name}</option>)}
      </select></label>
      <label className={label}>Booking date<input className={field} type="date" value={day} onChange={(event) => { setDay(event.target.value); reset(); }} /></label>
      <label className={label}>Party size<input className={field} type="number" min={1} max={1000} value={party}
        onChange={(event) => { setParty(event.target.valueAsNumber); reset(); }} /></label>
      <button className={field} disabled={!service || !day || !party || busy} onClick={() => void safe(async () => {
        const query = new URLSearchParams({ service, date: day, party_size: String(party) });
        const available = await client(slotList, `/slots?${query}`);
        setSlots(available.slots);
        if (!available.slots.length) setError("No times are available.");
      }, setError, setBusy)}>Find times</button>
    </div>
    {slots.length > 0 && <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      void safe(async () => {
        const request = key ?? requestKey();
        setKey(request);
        await client(booking, "", "post", { service, starts_at: instant(slot), party_size: party,
          customer: { name: fields.get("name"), phone: fields.get("phone"), email: fields.get("email") || null } }, undefined, request);
        success();
      }, setError, setBusy);
    }} onChange={() => setKey(undefined)}>
      <label className={label}>Time<select className={field} required value={slot} onChange={(event) => setSlot(event.target.value)}>
        <option value="">Select time</option>{slots.map((item) => <option key={item} value={item}>{at(item, data.timezone)}</option>)}
      </select></label>
      <label className={label}>Customer name<input className={field} name="name" required maxLength={100} /></label>
      <label className={label}>Phone<input className={field} type="tel" name="phone" required maxLength={26} /></label>
      <label className={label}>Email<input className={field} type="email" name="email" required={Boolean(data.rules.email_required)} /></label>
      <button className={button} disabled={busy}>Create booking</button>
    </form>}
  </Panel>;
}

type SetupProps = { client: Client; data: Setup; saved: (value: Setup) => void };
const numbers = {
  duration: ["Default duration (minutes)", 5, 720], interval: ["Slot interval (minutes)", 5, 120],
  notice: ["Minimum notice (minutes)", 0, 10080], horizon: ["Advance booking window (days)", 1, 365],
  prepare: ["Preparation buffer (minutes)", 0, 240], cleanup: ["Cleanup buffer (minutes)", 0, 240],
  concurrent: ["Maximum concurrent reservations per location", 1, 1000], min_party: ["Minimum party size", 1, 1000],
  max_party: ["Maximum party size", 1, 1000], capacity: ["Default service capacity", 1, 1000],
  cutoff: ["Cancellation and rescheduling cutoff (minutes)", 0, 10080],
  pending_minutes: ["Request hold (minutes)", 5, 1440], reminder: ["Email reminder (minutes before booking)", 5, 10080],
  retention_days: ["Contact retention for closed bookings (days)", 30, 3650],
} as const;
const checks = {
  manual: "Require business confirmation", cancel: "Allow customer cancellation", reschedule: "Allow customer rescheduling",
  combine_tables: "Allow multiple tables per reservation", email_required: "Require customer email",
  email_notifications: "Offer booking emails to customers", notify_owner: "Show new booking requests in the owner’s Vizo notifications",
} as const;

function Settings({ client, data, saved }: SetupProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const rules = Object.fromEntries([
      ...Object.keys(numbers).map((field) => [field, fields.get(field) === "" ? null : Number(fields.get(field))]),
      ...Object.keys(checks).map((field) => [field, fields.has(field)]),
      ...["instructions", "confirmation"].map((field) => [field, fields.get(field) || null]),
    ]);
    await safe(async () => { saved(await client(overview, "/configuration", "put", { enabled: fields.has("enabled"), rules, permissions: Object.fromEntries(data.team.map((member) => [member.id, fields.get(`permission-${member.id}`) || null])) })); setNotice("Booking settings saved."); }, setError, setBusy);
  }
  return <Panel title="Booking settings">
    <Feedback error={error || null} />{notice && <p role="status">{notice}</p>}
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={data.enabled} /> Enable bookings</label>
      <p className="text-sm text-slate-600">Availability uses {data.timezone}. Choose eligible locations while configuring services.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(numbers).map(([fieldName, [title, min, max]]) => <label className={label} key={fieldName}>{title}
          <input className={field} name={fieldName} type="number" min={min} max={max} required={fieldName !== "reminder"}
            defaultValue={String(data.rules[fieldName] ?? "")} /></label>)}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">{Object.entries(checks).map(([key, title]) =>
        <label key={key} className="flex items-center gap-2"><input type="checkbox" name={key} defaultChecked={Boolean(data.rules[key])} />{title}</label>)}</div>
      <p className="text-sm text-slate-600">Email {data.email_configured ? "configured" : "unconfigured"} · SMS and WhatsApp unconfigured</p>
      <label className={label}>Booking instructions<textarea className={field} name="instructions" maxLength={500} defaultValue={String(data.rules.instructions ?? "")} /></label>
      <label className={label}>Confirmation message<textarea className={field} name="confirmation" maxLength={500} defaultValue={String(data.rules.confirmation ?? "")} /></label>
      {data.team.length > 0 && <fieldset className="space-y-2"><legend className="font-semibold">Team booking access</legend>
        {data.team.map((member) => <label key={member.id} className={label}>{member.name}
          <select className={field} name={`permission-${member.id}`} defaultValue={member.permission}>
            <option value="">Use existing role</option><option value="read_only">Bookings read-only</option><option value="manager">Booking manager</option>
          </select></label>)}
      </fieldset>}
      <button className={button} disabled={busy}>Save settings</button>
    </form>
  </Panel>;
}

function Profiles({ client, data, saved }: SetupProps) {
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const profile = data.profiles.find((item) => item.id === selected);
  return <Panel title="Staff and resources">
    <Feedback error={error || null} />{notice && <p role="status">{notice}</p>}
    <label className={label}>Profile<select className={field} value={selected} onChange={(event) => setSelected(event.target.value)}>
      <option value="">New profile</option>{data.profiles.map((item) =>
        <option key={item.id} value={item.id}>{item.name} · {item.kind}{item.active ? "" : " · inactive"}</option>)}
    </select></label>
    {!data.locations.length ? <p>Add a business location before creating a profile.</p> :
      <form className="grid gap-3 sm:grid-cols-2" key={selected} onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        void safe(async () => {
          saved(await client(overview, "/profiles", "put", {
            id: selected || null, name: fields.get("name"), kind: profile?.kind ?? fields.get("kind"),
            location: profile?.location ?? fields.get("location"), capacity: Number(fields.get("capacity")),
            active: fields.has("active"), user: fields.get("user") ? Number(fields.get("user")) : null,
          }));
          setNotice("Profile saved.");
        }, setError, setBusy);
      }}>
        <label className={label}>Display name<input className={field} name="name" required maxLength={120} defaultValue={profile?.name} /></label>
        <label className={label}>Profile type<select className={field} name="kind" defaultValue={profile?.kind ?? "staff"} disabled={!!profile}>
          <option value="staff">Staff member</option><option value="resource">Resource</option><option value="table">Restaurant table</option>
        </select></label>
        <label className={label}>Location<select className={field} name="location" defaultValue={profile?.location ?? data.locations[0].id} disabled={!!profile}>
          {data.locations.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        <label className={label}>Capacity<input className={field} name="capacity" type="number" min={1} max={1000} required defaultValue={profile?.capacity ?? 1} /></label>
        <label className={label}>Existing team member ID (optional)<input className={field} name="user" type="number" min={1} defaultValue={profile?.user ?? ""} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={profile?.active ?? true} /> Active</label>
        <button className={button} disabled={busy}>Save profile</button>
      </form>}
  </Panel>;
}

function Services({ client, data, saved }: SetupProps) {
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const item = data.services.find((value) => value.id === selected);
  return <Panel title="Bookable services">
    <Feedback error={error || null} />{notice && <p role="status">{notice}</p>}
    <label className={label}>Configured service<select className={field} value={selected} onChange={(event) => setSelected(event.target.value)}>
      <option value="">Configure an offering</option>{data.services.map((value) => <option key={value.id} value={value.id}>{value.name ?? "Unavailable offering"} · {data.locations.find((entry) => entry.id === value.location)?.name}</option>)}
    </select></label>
    {!data.catalog.length || !data.locations.length ? <p>A published, available offering and an active location are required.</p> :
      <ServiceForm key={selected} item={item} data={data} busy={busy} save={(payload) => {
        void safe(async () => { saved(await client(overview, "/offerings", "put", payload)); setNotice("Bookable service saved."); }, setError, setBusy);
      }} />}
  </Panel>;
}

function ServiceForm({ item, data, busy, save }: {
  item?: Setup["services"][number]; data: Setup; busy: boolean; save: (payload: object) => void;
}) {
  const [location, setLocation] = useState(item?.location ?? data.locations[0].id);
  const [mode, setMode] = useState(item?.mode ?? "request");
  const rules = Array.isArray(item?.rules) ? {} : item?.rules;
  return <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const options = Object.fromEntries(["duration", "prepare", "cleanup", "capacity", "min_party", "max_party"]
      .filter((name) => fields.get(name) !== "").map((name) => [name, Number(fields.get(name))]));
    save({
      offering: item?.offering ?? fields.get("offering"), location, mode, active: fields.has("active"),
      profiles: fields.getAll("profile"),
      rules: { ...options, ...(fields.get("manual") === "" ? {} : { manual: fields.get("manual") === "yes" }), instructions: fields.get("instructions") || null },
    });
  }}>
    <label className={label}>Offering<select className={field} required name="offering" defaultValue={item?.offering ?? ""} disabled={!!item?.offering}>
      <option value="">Select an offering</option>{data.catalog.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
      {item?.offering && !data.catalog.some((entry) => entry.id === item.offering) && <option value={item.offering}>Unavailable offering</option>}
    </select></label>
    <label className={label}>Location<select className={field} value={location} onChange={(event) => setLocation(event.target.value)} disabled={!!item}>
      {data.locations.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
    </select></label>
    <label className={label}>Booking mode<select className={field} value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
      <option value="request">Request</option><option value="staff">Staff appointment</option><option value="resource">Resource appointment</option>
      <option value="capacity">Capacity reservation</option><option value="table">Table reservation</option>
    </select></label>
    <label className={label}>Confirmation<select className={field} name="manual" defaultValue={rules?.manual === undefined ? "" : rules.manual ? "yes" : "no"}>
      <option value="">Use business setting</option><option value="yes">Require approval</option><option value="no">Confirm automatically</option></select></label>
    {(["duration", "prepare", "cleanup", "capacity", "min_party", "max_party"] as const).map((name) =>
      <label className={label} key={name}>{numbers[name][0]}<input className={field} name={name} type="number" min={numbers[name][1]}
        max={numbers[name][2]} placeholder="Use business setting" defaultValue={String(rules?.[name] ?? "")} /></label>)}
    {["staff", "resource", "table"].includes(mode) && <fieldset className="space-y-2 sm:col-span-2" key={`${location}-${mode}`}>
      <legend>Assigned profiles</legend>
      {data.profiles.filter((entry) => entry.kind === mode && entry.location === location).map((entry) => <label key={entry.id} className="flex items-center gap-2">
        <input type="checkbox" name="profile" value={entry.id} defaultChecked={item?.profiles.includes(entry.id)} />{entry.name}{entry.active ? "" : " · inactive"}
      </label>)}
    </fieldset>}
    <label className={`${label} sm:col-span-2`}>Instructions<textarea className={field} name="instructions" maxLength={500} defaultValue={String(rules?.instructions ?? "")} /></label>
    <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={item?.active ?? false} /> Available for booking</label>
    <button className={button} disabled={busy}>Save service</button>
  </form>;
}

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parsePeriods = (value: string) => value.trim() ? value.split(",").map((range) => range.trim().split(/\s*[-–]\s*/)) : [];
type Schedule = z.infer<typeof schedule>;

function Availability({ client, data }: { client: Client; data: Setup }) {
  const [location, setLocation] = useState(data.locations[0]?.id ?? "");
  const [profile, setProfile] = useState("");
  return <Panel title="Availability">
    <div className="flex flex-wrap gap-3">
      <label className={label}>Schedule location<select className={field} value={location} onChange={(event) => { setLocation(event.target.value); setProfile(""); }}>
        {data.locations.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label>
      <label className={label}>Schedule scope<select className={field} value={profile} onChange={(event) => setProfile(event.target.value)}>
        <option value="">Location booking hours</option>{data.profiles.filter((entry) => entry.location === location).map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
      </select></label>
    </div>
    {location ? <ScheduleEditor key={`${location}-${profile}`} client={client} location={location} profile={profile} /> : <p>Add a location to configure availability.</p>}
  </Panel>;
}

function ScheduleEditor({ client, location, profile }: { client: Client; location: string; profile: string }) {
  const query = new URLSearchParams({ location, ...(profile ? { profile } : {}) });
  const path = `/schedule?${query}`;
  const load = useCallback((signal: AbortSignal) => client(schedule, path, "get", undefined, signal), [client, path]);
  const result = useRequest(load);
  if (!result?.value) return result?.error ? <Feedback error={result.error} /> : <p role="status">Loading schedule…</p>;
  return <ScheduleForm original={result.value} save={(data) => client(schedule, "/schedule", "put", { location, profile: profile || null, ...data })} />;
}

function ScheduleForm({ original, save }: { original: Schedule; save: (data: object) => Promise<Schedule> }) {
  const [exceptions, setExceptions] = useState<Record<string, string[][]>>(() => Object.fromEntries(Object.entries(original.exceptions)));
  const [date, setDate] = useState("");
  const [hours, setHours] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  return <form className="space-y-4" onSubmit={(event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const weekly = Object.fromEntries(days.map((day, index) => [String(index), parsePeriods(String(fields.get(day) ?? ""))]));
    void safe(async () => { await save({ weekly, exceptions }); setNotice("Availability saved."); }, setError, setBusy);
  }}>
    <Feedback error={error || null} />{notice && <p role="status">{notice}</p>}
    <p className="text-sm text-slate-600">Enter local time ranges such as 09:00-12:00, 13:00-17:00. Gaps are breaks. Empty weekdays have no booking hours.</p>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {days.map((day, index) => <label className={label} key={day}>{day}<input className={field} name={day}
        defaultValue={(Array.isArray(original.weekly) ? original.weekly[index] : original.weekly[String(index)])?.map((range) => range.join("-")).join(", ") ?? ""} /></label>)}
    </div>
    <fieldset className="space-y-2"><legend className="font-semibold">Date exceptions and time off</legend>
      <div className="flex flex-wrap items-end gap-2">
        <label className={label}>Exception date<input className={field} type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label className={label}>Hours (empty closes the day)<input className={field} value={hours} onChange={(event) => setHours(event.target.value)} /></label>
        <button className={field} disabled={!date} type="button" onClick={() => { setExceptions({ ...exceptions, [date]: parsePeriods(hours) }); setDate(""); setHours(""); }}>Add exception</button>
      </div>
      <ul className="space-y-2">{Object.entries(exceptions).sort().map(([day, periods]) => <li key={day} className="flex flex-wrap items-center gap-2">
        <span>{day} · {periods.length ? periods.map((range) => range.join("–")).join(", ") : "Closed"}</span>
        <button className={field} type="button" onClick={() => setExceptions(Object.fromEntries(Object.entries(exceptions).filter(([candidate]) => candidate !== day)))}>Remove</button>
      </li>)}</ul>
    </fieldset>
    <button className={button} disabled={busy}>Save availability</button>
  </form>;
}


const customerList = z.object({
  items: z.array(z.object({ key: z.string().regex(/^[a-f0-9]{64}$/), name: z.string().nullable(),
    email: z.string().nullable(), phone: z.string().nullable(), total: z.number() })),
  page: z.number(), pages: z.number(),
});

function Customers({ client, data }: { client: Client; data: Setup }) {
  const [selected, setSelected] = useState("");
  const [reference, setReference] = useState("");
  const [page, setPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [contact, setContact] = useState("");
  const [filter, setFilter] = useState("");
  const [revision, setRevision] = useState(0);
  const load = useCallback(async (signal: AbortSignal) => {
    const listing = filter
      ? await client(customerList, "/customers/search", "post", { page, contact: filter }, signal)
      : await client(customerList, `/customers?page=${page}`, "get", undefined, signal);
    return { list: listing, revision };
  }, [client, page, filter, revision]);
  const loadHistory = useCallback((signal: AbortSignal) => selected
    ? client(bookingList, `/customers/${selected}?page=${historyPage}`, "get", undefined, signal)
    : Promise.resolve(undefined), [client, selected, historyPage]);
  const result = useRequest(load);
  const history = useRequest(loadHistory);
  const list = result?.value?.list;
  return <Panel title="Booking customers">
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); setFilter(contact.trim()); setPage(1); }}>
      <label className={label}>Exact customer email or phone<input className={field} value={contact} onChange={(event) => setContact(event.target.value)} /></label>
      <button className={field}>Search</button>
    </form>
    <Feedback error={result?.error ?? history?.error ?? null} />
    {!result && <p role="status">Loading customers…</p>}
    {list && (list.items.length ? <ul className="space-y-2">{list.items.map((row) => <li key={row.key} className="rounded border border-slate-200 p-3">
      <p>{row.name} · {row.email ?? row.phone}</p>
      <button className={field} onClick={() => { setSelected(row.key); setHistoryPage(1); setReference(""); }}>View history ({row.total})</button>
    </li>)}</ul> : <p>No booking customers match this search.</p>)}
    {list && list.pages > 1 && <div className="flex gap-2">
      <button className={field} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous customers</button>
      <button className={field} disabled={page >= list.pages} onClick={() => setPage(page + 1)}>Next customers</button>
    </div>}
    {selected && <Panel title="Customer booking history">
      {!history && <p role="status">Loading history…</p>}
      {history?.value?.items.map((item) => <Entry key={item.id} item={item} zone={data.timezone} open={setReference} showDate />)}
      {history?.value && history.value.pages > 1 && <div className="flex gap-2">
        <button className={field} disabled={historyPage === 1} onClick={() => setHistoryPage(historyPage - 1)}>Previous history page</button>
        <button className={field} disabled={historyPage >= history.value.pages} onClick={() => setHistoryPage(historyPage + 1)}>Next history page</button>
      </div>}
    </Panel>}
    {reference && <Details key={reference} id={reference} client={client} data={data} close={() => setReference("")}
      refresh={() => setRevision((value) => value + 1)} />}
  </Panel>;
}
