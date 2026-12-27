import { buildHeroData } from "./data";

import {
  HeroImage,
  HeroActions,
  type HeroProps,
} from "./shared";

export function BentoGridHero(props: HeroProps) {

  const { title, description, slides } =
    buildHeroData(props);

  return (
    <section
      id={`${props.prefix}-home`}
      className="mx-auto max-w-7xl
        px-4 py-6 @3xl:px-8">

      <div className="grid gap-3
        @3xl:grid-cols-3">

        <div className="flex min-h-80
          flex-col items-center
          justify-center rounded-3xl
          bg-stone-100 p-8 text-center
          @3xl:col-span-2">

          <span className="mb-4 text-xs
            font-semibold uppercase
            tracking-[0.2em] text-stone-500">
            {props.content.business.type}
          </span>

          <h1 className="font-serif
            text-4xl font-semibold
            tracking-tight @3xl:text-6xl">
            {title}
          </h1>

          <p className="mt-5 max-w-xl
            line-clamp-3 leading-relaxed
            text-stone-600">
            {description}
          </p>

          <HeroActions prefix={props.prefix} />

        </div>

        {slides.slice(0, 4).map((slide, i) => (
          <HeroImage
            key={slide.id}
            slide={slide}
            renderImage={props.renderImage}
            eager={i === 0}
            className="min-h-56 rounded-3xl
              @3xl:min-h-72"
          />
        ))}
      </div>
    </section>
  );
}
