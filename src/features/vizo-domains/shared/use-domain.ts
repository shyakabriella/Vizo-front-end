"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { z } from "zod";

import { domainRequest, type DomainRequestOptions } from "../api";
import type { DomainMeta } from "../contracts";
import { domainErrorMessage } from "../errors";
import type { DomainOperation } from "../operations";
import { errorStatus, mutationOutcome } from "./outcome";

type QueryState<T> = { key: string; data: T | null; meta: DomainMeta | null; error: string; status: number | null };

/** Bounded polling: 8 seconds for the first two minutes, then 30 seconds, stopping after 15 minutes. */
export function pollDelay(elapsed: number): number | null {
  if (elapsed > 15 * 60_000) return null;
  return elapsed < 2 * 60_000 ? 8_000 : 30_000;
}

export function useDomainQuery<T extends z.ZodType>(
  operation: DomainOperation,
  schema: T,
  options: Pick<DomainRequestOptions, "path" | "query"> = {},
  settings: { enabled?: boolean; poll?: (data: z.infer<T>) => boolean } = {},
) {
  const { enabled = true, poll } = settings;
  const key = JSON.stringify([operation, options]);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<QueryState<z.infer<T>> | null>(null);
  const [settled, setSettled] = useState("");
  const latest = useRef({ schema, poll });
  const run = `${key}#${attempt}`;

  useEffect(() => {
    latest.current = { schema, poll };
  });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const started = Date.now();
    const [name, request] = JSON.parse(key) as [DomainOperation, typeof options];
    let timer: number | undefined;

    async function load() {
      let again = false;
      try {
        const response = await domainRequest(name, latest.current.schema, { ...request, signal: controller.signal });
        if (controller.signal.aborted) return;
        const data = response.data as z.infer<T>;
        setState({ key, data, meta: response.meta, error: "", status: null });
        again = latest.current.poll?.(data) ?? false;
      } catch (cause) {
        if (controller.signal.aborted) return;
        const status = errorStatus(cause);
        setState((previous) => ({
          key,
          data: previous?.key === key ? previous.data : null,
          meta: previous?.key === key ? previous.meta : null,
          error: domainErrorMessage(cause),
          status,
        }));
        again = Boolean(latest.current.poll) && (status === null || status === 429 || status >= 500);
      }
      setSettled(run);
      const delay = again ? pollDelay(Date.now() - started) : null;
      if (delay !== null) timer = window.setTimeout(schedule, delay);
    }

    function schedule() {
      if (document.visibilityState === "visible") void load();
      else timer = window.setTimeout(schedule, 5_000);
    }

    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [enabled, key, run]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const current = state?.key === key ? state : null;

  return {
    data: current?.data ?? null,
    pagination: current?.meta?.pagination ?? null,
    error: current?.error ?? "",
    status: current?.status ?? null,
    loading: enabled && settled !== run,
    reload,
  };
}

/** One mutation at a time. Never retries: an uncertain result is reported so the caller can read the server state. */
export function useDomainAction() {
  const pending = useRef(false);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async <T extends z.ZodType>(
    operation: DomainOperation,
    schema: T,
    options: DomainRequestOptions,
    handlers: {
      success?: string;
      onSuccess?: (data: z.infer<T>) => void;
      onError?: (error: unknown, outcome: "rejected" | "uncertain") => void;
    } = {},
  ): Promise<boolean> => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await domainRequest(operation, schema, options);
      if (mounted.current) {
        setNotice(handlers.success ?? "");
        handlers.onSuccess?.(response.data as z.infer<T>);
      }
      return true;
    } catch (cause) {
      if (mounted.current) {
        setError(domainErrorMessage(cause));
        handlers.onError?.(cause, mutationOutcome(cause));
      }
      return false;
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }, []);

  return { busy, error, notice, run, setError, setNotice };
}

/** A clock that is only read after mount, so render stays pure. */
export function useNow(interval = 1_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), interval);
    return () => window.clearInterval(timer);
  }, [interval]);
  return now;
}
