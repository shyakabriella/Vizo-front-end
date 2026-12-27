"use client";

import { useCallback, useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api";
import { Feedback, field, useRequest } from "@/features/vizo-sites/ui";

type Activation = { enabled: boolean; activation_available: boolean };

export function AdminCommerceActivation({ business }: { business: string }) {
  const path = `/admin/businesses/${encodeURIComponent(business)}/commerce-activation`;
  const result = useRequest(useCallback(async (signal: AbortSignal) =>
    (await api.get<{ data: Activation }>(path, { signal })).data.data, [path]));
  const [changed, setChanged] = useState<Activation>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const state = changed ?? result?.value;

  async function change(enabled: boolean) {
    setBusy(true);
    setError("");
    try {
      const response = await api.put<{ data: Activation }>(path, { enabled });
      setChanged(response.data.data);
    } catch (failure) {
      setError(getApiErrorMessage(failure, "Could not update ordering activation."));
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-2 border-t border-slate-200 px-5 py-3" aria-label="Public ordering activation">
    <h3 className="text-sm font-semibold">Public ordering activation</h3>
    <Feedback error={error || result?.error || null} />
    {!state && !result?.error && <p role="status" className="text-sm">Loading ordering configuration…</p>}
    {state && <>
      <p className="text-sm" role="status">{state.enabled ? "Business ordering is enabled." : "Business ordering is disabled."}</p>
      {!state.enabled && !state.activation_available && <p className="text-sm text-slate-600">Activation requires platform public ordering, an approved hosted website, and an eligible product.</p>}
      {(state.enabled || state.activation_available) && <button className={field} type="button" disabled={busy}
        onClick={() => void change(!state.enabled)}>{state.enabled ? "Disable public ordering" : "Enable public ordering"}</button>}
    </>}
  </section>;
}
