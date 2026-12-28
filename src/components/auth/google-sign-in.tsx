"use client";

import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/services/auth.service";
import type { User } from "@/types/auth";

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
export const googleEnabled = Boolean(clientId);
const script = "https://accounts.google.com/gsi/client?hl=en";

type Google = { accounts: { id: { initialize: (options: { client_id: string; callback: (answer: { credential: string }) => void }) => void; renderButton: (element: HTMLElement, options: Record<string, unknown>) => void } } };

/** Hidden until a Google client id is configured for the site. */
export function GoogleSignIn({ customer, onDone }: { customer: boolean; onDone: (user: User) => void }) {
  const { google } = useAuth();
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const latest = useRef({ customer, google, onDone });

  useEffect(() => {
    latest.current = { customer, google, onDone };
  });

  useEffect(() => {
    if (!clientId || !box.current) return;
    const element = box.current;
    let active = true;
    const start = () => {
      const api = (window as unknown as { google?: Google }).google;
      if (!active || !api) return;
      api.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          setError("");
          latest.current.google(credential, latest.current.customer)
            .then((user) => latest.current.onDone(user))
            .catch((cause) => setError(getApiErrorMessage(cause, "Google sign-in did not work. Please try again.")));
        },
      });
      api.accounts.id.renderButton(element, { theme: "outline", size: "large", text: "continue_with", locale: "en", width: Math.min(360, element.clientWidth || 360) });
    };
    let tag = document.querySelector<HTMLScriptElement>(`script[src="${script}"]`);
    if (!tag) {
      tag = document.createElement("script");
      tag.src = script;
      tag.async = true;
      document.head.append(tag);
    }
    if ((window as unknown as { google?: Google }).google) start();
    else tag.addEventListener("load", start);
    return () => {
      active = false;
      tag.removeEventListener("load", start);
    };
  }, []);

  if (!clientId) return null;

  return (
    <div className="mt-6 min-w-0">
      <div ref={box} className="flex min-h-11 justify-center" />
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
      <p className="mt-5 text-center text-sm text-slate-600">or use your email</p>
    </div>
  );
}
