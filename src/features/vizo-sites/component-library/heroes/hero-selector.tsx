"use client";

import {
  heroRegistry,
  type HeroKey,
} from "./registry";

export function HeroSelector({
  selected,
  onSelect,
}: {
  selected: HeroKey;
  onSelect: (hero: HeroKey) => void;
}) {
  return (
    <section className="border-b
      border-indigo-100 bg-white p-4">

      <div className="mb-4">

        <h2 className="text-sm font-semibold
          text-slate-900">
          Choose a hero design
        </h2>

        <p className="mt-1 text-xs
          text-slate-500">
          Preview different professional layouts.
        </p>

      </div>

      <div className="grid grid-cols-2 gap-2
        @3xl:grid-cols-4">

        {heroRegistry.map((hero, index) => (
          <button
            key={hero.id}
            type="button"
            aria-pressed={selected === hero.id}
            onClick={() => onSelect(hero.id)}
            className={`rounded-xl border p-3
              text-left transition ${
              selected === hero.id
                ? "border-indigo-600 bg-indigo-50"
                : "border-slate-200 bg-white hover:border-slate-400"
            }`}>

            <div className="mb-2 overflow-hidden
              rounded-md bg-slate-100 p-2">

              <div className={`flex h-12
                items-center justify-center
                rounded ${
                [0, 2, 4, 7].includes(index)
                  ? "bg-slate-800"
                  : "bg-stone-300"
              }`}>

                <span className={`h-2 rounded
                  ${
                  index === 3
                    ? "w-3/4 bg-white/60"
                    : "w-1/2 bg-white/80"
                }`} />

              </div>
            </div>

            <span className="block text-xs
              font-semibold text-slate-800">
              {hero.name}
            </span>

            <span className="mt-1 block text-xs
              leading-snug text-slate-500">
              {hero.description}
            </span>

          </button>
        ))}

      </div>
    </section>
  );
}
