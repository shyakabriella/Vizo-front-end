"use client";

import { useState } from "react";
import { buildHeroData } from "./data";

import {
  HeroImage,
  type HeroProps,
} from "./shared";

export function SearchFocusedHero(props: HeroProps) {

  const [query, setQuery] = useState("");

  const { title, description, cover } =
    buildHeroData(props);

  return (
    <section
      id={`${props.prefix}-home`}
      className="relative overflow-hidden
        bg-stone-950">

      <HeroImage
        slide={cover}
        renderImage={props.renderImage}
        eager
        className="h-[520px] @3xl:h-[600px]"
      />

      <div className="absolute inset-0 bg-black/60" />

      <div className="absolute inset-0
        flex flex-col items-center
        justify-center px-6 text-center
        text-white">

        <h1 className="font-serif
          text-4xl font-semibold
          @3xl:text-7xl">
          {title}
        </h1>

        <p className="mt-5 max-w-xl
          line-clamp-3 leading-relaxed">
          {description}
        </p>

        <form
          onSubmit={event => {
            event.preventDefault();

            props.onSearch?.(query);

            document.getElementById(
              `${props.prefix}-menu`
            )?.scrollIntoView({
              behavior: "auto",
              block: "start",
            });
          }}
          className="mt-8 flex w-full
            max-w-2xl flex-wrap gap-2
            rounded-2xl bg-white p-2
            text-stone-900 @3xl:rounded-full">

          <input
            type="search"
            aria-label="Search menu"
            placeholder="What are you looking for?"
            value={query}
            onChange={event =>
              setQuery(event.target.value)
            }
            className="min-w-0 flex-1
              rounded-full px-4 py-3
              text-sm outline-none"
          />

          <button
            type="submit"
            className="rounded-full
              bg-[var(--brand)] px-7 py-3
              text-sm font-semibold
              text-[var(--brand-ink)]">
            Search
          </button>

        </form>

      </div>
    </section>
  );
}
