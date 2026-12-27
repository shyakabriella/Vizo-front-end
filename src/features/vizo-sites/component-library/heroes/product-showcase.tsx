"use client";

import { useState } from "react";
import { buildHeroData } from "./data";

import {
  HeroImage,
  HeroActions,
  type HeroProps,
} from "./shared";

export function ProductShowcaseHero(props: HeroProps) {

  const data = buildHeroData(props);

  const items = data.products.length
    ? data.products
    : data.slides;

  const [index, setIndex] = useState(0);

  const active = items[index % items.length];

  return (
    <section
      id={`${props.prefix}-home`}
      className="mx-auto max-w-7xl
        px-5 py-8 @3xl:px-8">

      <div className="overflow-hidden
        rounded-[2rem] bg-stone-100">

        <div className="grid gap-5
          @3xl:grid-cols-2">

          <HeroImage
            slide={active}
            renderImage={props.renderImage}
            eager
            className="h-[360px]
              @3xl:h-[500px]"
          />

          <div className="flex flex-col
            justify-center p-8 @3xl:p-12">

            <span className="mb-4 text-xs
              font-semibold uppercase
              tracking-[0.2em]
              text-stone-500">
              Explore our selection
            </span>

            <h1 className="font-serif
              text-4xl font-semibold
              @3xl:text-5xl">
              {active.title}
            </h1>

            <p className="mt-5 line-clamp-4
              leading-relaxed text-stone-600">
              {active.description}
            </p>

            {active.price && (
              <strong className="mt-6
                text-3xl font-semibold">
                {active.price}
              </strong>
            )}

            <HeroActions prefix={props.prefix} />

          </div>
        </div>

        <div className="flex gap-3
          overflow-x-auto p-4">

          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Show ${item.title}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={`w-24 shrink-0
                overflow-hidden rounded-xl
                border-2 @3xl:w-32 ${
                i === index
                  ? "border-[var(--brand)]"
                  : "border-transparent"
              }`}>

              <HeroImage
                slide={item}
                renderImage={props.renderImage}
                className="aspect-square"
              />

              <span className="block truncate
                bg-white p-2 text-xs">
                {item.title}
              </span>

            </button>
          ))}
        </div>
      </div>

    </section>
  );
}
