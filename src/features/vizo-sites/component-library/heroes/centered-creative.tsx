import { buildHeroData } from "./data";

import {
  HeroImage,
  HeroActions,
  type HeroProps,
} from "./shared";

export function CenteredCreativeHero(
  props: HeroProps
) {

  const { title, description, cover } =
    buildHeroData(props);

  return (
    <section
      id={`${props.prefix}-home`}
      className="mx-auto max-w-7xl
        px-5 py-12 @3xl:px-10">

      <div className="mx-auto max-w-4xl
        text-center">

        <p className="mb-6 text-xs
          font-semibold uppercase
          tracking-[0.25em]
          text-stone-500">
          {props.content.business.type}
        </p>

        <h1 className="break-words
          font-serif text-5xl
          font-semibold leading-none
          tracking-tighter @3xl:text-7xl
          @5xl:text-8xl">
          {title}
        </h1>

        <p className="mx-auto mt-6 max-w-2xl
          line-clamp-3 leading-relaxed
          text-stone-600">
          {description}
        </p>

        <HeroActions prefix={props.prefix} />
      </div>

      <HeroImage
        slide={cover}
        renderImage={props.renderImage}
        eager
        className="mt-10 h-72 rounded-[2rem]
          @3xl:h-[440px]"
      />

    </section>
  );
}
