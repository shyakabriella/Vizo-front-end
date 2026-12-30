"use client";

import { useParams, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { day, serverBadge } from "@/features/cloud/status";
import { Badge, Confirm, Facts, Feedback, Field, Notice, PageHeader, Panel, styles, TextLink } from "@/features/vizo-domains/shared/ui";
import { changeCloudServer, type CloudAction, cloudError, type CloudServer, type CloudServerPage, getCloudServer, reinstallCloudServer, renewCloudServer, rwf, showCloudPassword } from "@/services/cloud.service";

export default function CloudServerDetailPage() {
  const { server: id } = useParams<{ server: string }>();
  const router = useRouter();
  const [server, setServer] = useState<CloudServerPage | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Faster while something changes.
  const wait = !server ? 0 : server.installing || server.power === "changing" ? 15_000 : 60_000;

  useEffect(() => {
    let active = true;
    const load = () => getCloudServer(id).then((data) => { if (active) setServer(data); }, (reason) => active && setError(cloudError(reason)));
    if (wait === 0) void load();
    const timer = wait === 0 ? undefined : window.setInterval(load, wait);
    return () => { active = false; window.clearInterval(timer); };
  }, [id, wait]);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (reason) {
      setError(cloudError(reason));
    } finally {
      setBusy(false);
    }
  }

  const update = (next: CloudServer) => setServer((old) => old && { ...old, ...next });
  const change = (action: CloudAction, text: string) => void run(async () => {
    update(await changeCloudServer(id, action));
    if (action === "reset-password") setPassword("");
    setNotice(text);
  });
  const reveal = () => void run(async () => {
    setPassword((await showCloudPassword(id)).password);
    setServer((old) => old && { ...old, password_ready: false });
  });

  const usable = server?.status === "active" && !server.installing;

  return <div className="mx-auto max-w-4xl space-y-6">
    <PageHeader eyebrow="Vizo Cloud" title={server?.label ?? "Server"}><TextLink href="/dashboard/cloud">All servers</TextLink></PageHeader>
    <Feedback error={error} notice={notice} />
    {!server ? !error && <p role="status" className="text-sm text-slate-600">Loading…</p> : <>
      {server.status === "suspended" && <Notice tone="danger">This server is stopped because the paid time ended. Your data is still there. Renew before {server.deleted_at ? day(server.deleted_at) : "it is deleted"}, or all data is deleted and cannot be recovered.</Notice>}
      {server.installing && <Notice>The new system is being installed. This usually takes some minutes. We send you an email when it is ready.</Notice>}
      <Panel title="Your server" actions={<Badge {...serverBadge(server)} />}>
        <Facts items={[["Address", server.ip ?? ""], ["User", server.user], ["Paid until", day(server.paid_until)], ["Size", `${server.product.name}: ${server.product.cpu} vCPU, ${server.product.ram_gb} GB RAM, ${server.product.disk_gb} GB SSD`], ["System", server.system], ["Location", server.product.region === "EU" ? "European Union" : server.product.region]]} />
        {usable && <>
          <p className="text-sm text-slate-700">Sign in with: <code className="rounded bg-slate-100 px-1.5 py-0.5">ssh {server.user}@{server.ip}</code></p>
          {password ? <Notice tone="warning"><p className="font-semibold">Save this password now. It is not shown again.</p><p className="mt-2 select-all break-all font-mono text-base">{password}</p></Notice>
            : server.password_ready ? <Confirm label="Show the password" confirmLabel="Show it now" tone="primary" disabled={busy} message="The password is shown one time. Have a safe place ready to save it." onConfirm={reveal} />
              : <p className="text-sm text-slate-600">{server.access === "ssh" ? "Use your SSH key to sign in." : "The password was already shown. Reset it below if you lost it."}</p>}
        </>}
      </Panel>
      <Renew server={server} busy={busy} onRenew={(months) => void run(async () => {
        const order = await renewCloudServer(id, { months, amount: server.monthly_rwf * months, terms_version: server.terms_version });
        router.push(`/dashboard/cloud/${order.id}`);
      })} />
      {usable && <>
        <Panel title="Power"><div className="flex flex-wrap gap-2">
          <button type="button" className={styles.primary} disabled={busy || server.power === "running"} onClick={() => change("start", "The server is starting.")}>Start</button>
          <Confirm label="Restart" message="Programs on the server stop for a moment." disabled={busy || server.power === "stopped"} onConfirm={() => change("restart", "The server is restarting.")} />
          <Confirm label="Stop" message="The server shuts down and your websites and programs go offline. The paid time continues." disabled={busy || server.power === "stopped"} onConfirm={() => change("stop", "The server is shutting down.")} />
          <Confirm label="Force stop" message="This cuts the power. Data that is not saved can be lost. Use it only when Stop does not work." disabled={busy || server.power === "stopped"} onConfirm={() => change("force-stop", "The server is switched off.")} />
        </div></Panel>
        <Panel title="Reset the password" description="Vizo makes a new password for the user root. The old one stops working.">
          <Confirm label="Reset password" message="The server may restart. Programs that use the old password stop working." disabled={busy} onConfirm={() => change("reset-password", "The new password is ready above. It can take a minute before it works.")} /></Panel>
        <Reinstall server={server} busy={busy} onReinstall={(form) => void run(async () => { update(await reinstallCloudServer(id, form)); setPassword(""); })} />
      </>}
    </>}
  </div>;
}

function Renew({ server, busy, onRenew }: { server: CloudServerPage; busy: boolean; onRenew: (months: number) => void }) {
  const [months, setMonths] = useState(1);
  return <Panel title="Renew" description="Pay with Mobile Money. The new time starts where the paid time ends. Nothing is charged automatically.">
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); onRenew(months); }}>
      <Field label="Renew for">{(id) => <select id={id} className={styles.input} value={months} onChange={(event) => setMonths(Number(event.target.value))}>{server.months.map((m) => <option key={m} value={m}>{m === 1 ? "1 month" : `${m} months`}</option>)}</select>}</Field>
      <button type="submit" className={styles.primary} disabled={busy}>Continue to payment: {rwf(server.monthly_rwf * months)}</button>
    </form>
    <p className="text-xs text-slate-600">By renewing you accept the current <a href="/cloud/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-700 underline">Vizo Cloud terms</a>.</p>
  </Panel>;
}

function Reinstall({ server, busy, onReinstall }: { server: CloudServerPage; busy: boolean; onReinstall: (form: { system: string; access: "password" | "ssh"; ssh_key?: string; confirm: string }) => void }) {
  const [system, setSystem] = useState(Object.keys(server.systems)[0]);
  const [access, setAccess] = useState<"password" | "ssh">("password");
  const [key, setKey] = useState("");
  const [confirm, setConfirm] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    onReinstall({ system, access, ssh_key: access === "ssh" ? key.trim() : undefined, confirm: confirm.trim() });
  }

  return <Panel title="Reinstall" description="This erases everything on the server and installs a clean system. It cannot be undone.">
    <form onSubmit={submit} className="max-w-md space-y-4">
      <Field label="New system">{(id) => <select id={id} className={styles.input} value={system} onChange={(event) => setSystem(event.target.value)}>{Object.entries(server.systems).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>}</Field>
      <Field label="Sign in with">{(id) => <select id={id} className={styles.input} value={access} onChange={(event) => setAccess(event.target.value as "password" | "ssh")}><option value="password">A password that Vizo makes</option><option value="ssh">My SSH key</option></select>}</Field>
      {access === "ssh" && <Field label="Public SSH key" hint="Paste the public key only. Never send your private key.">{(id, hint) => <textarea id={id} aria-describedby={hint} required rows={3} maxLength={500} spellCheck={false} className={`${styles.input} font-mono`} value={key} onChange={(event) => setKey(event.target.value)} />}</Field>}
      <Field label={`Type the server name to confirm: ${server.label}`}>{(id) => <input id={id} required autoComplete="off" autoCapitalize="none" spellCheck={false} className={styles.input} value={confirm} onChange={(event) => setConfirm(event.target.value)} />}</Field>
      <button type="submit" className={styles.danger} disabled={busy || confirm.trim() !== server.label}>Erase and reinstall</button>
    </form>
  </Panel>;
}
