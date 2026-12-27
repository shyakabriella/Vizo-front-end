"use client";

import { type FormEvent, useState } from "react";

const whatsapp = "https://wa.me/250782667888?text=";

/** Shown while online registration is closed. The team checks each name by hand. */
export function HomeDomainRequest() {
  const [name, setName] = useState("");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = `Hello Vizo, I would like to register this domain name: ${name.trim()}`;
    window.location.assign(whatsapp + encodeURIComponent(text));
  }

  return (
    <section
      id="find-a-domain"
      aria-labelledby="home-domains"
      className="scroll-mt-6 bg-[#f5f7fa] px-5 py-16 sm:px-8 lg:px-12 lg:py-20"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-semibold text-teal-700">Vizo Domains</p>
        <h2
          id="home-domains"
          className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl"
        >
          Register your domain name
        </h2>
        <p className="mt-4 text-base leading-7 text-slate-600">
          Tell us the name you want. We will check if it is available and reply
          with the price. You do not need a business listing or a Vizo website.
        </p>

        <form
          onSubmit={send}
          className="mt-8 flex flex-col gap-3 text-left sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="domain-request"
              className="text-sm font-semibold text-slate-800"
            >
              Domain name you want
            </label>
            <input
              id="domain-request"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              pattern=".*\S.*"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder="mybusiness.com"
              className="mt-2 h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition placeholder:text-slate-500 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center rounded-md bg-teal-700 px-7 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            Request this domain
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-600">
          This opens WhatsApp with your message ready to send. Online search and
          payment are coming soon.
        </p>
      </div>
    </section>
  );
}
