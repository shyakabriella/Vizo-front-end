import { buildHeroData } from "./data";

import {
  HeroImage,
  HeroActions,
  type HeroProps,
} from "./shared";

export function CinematicHero(props: HeroProps) {

  const { title, description, cover } =
    buildHeroData(props);

  return (
    <section
      id={`${props.prefix}-home`}
      className="relative overflow-hidden
        bg-stone-950"
    >
      <HeroImage
        slide={cover}
        renderImage={props.renderImage}
        eager
        className="h-[580px] @3xl:h-[720px]"
      />

      <div className="absolute inset-0
        bg-gradient-to-t from-black/90
        via-black/45 to-black/25" />

      <div className="absolute inset-0
        flex flex-col items-center
        justify-center px-7 text-center
        text-white">

        <p className="mb-5 text-xs uppercase
          tracking-[0.3em] text-white/80">
          {props.content.business.type}
        </p>

        <h1 className="max-w-5xl break-words
          font-serif text-5xl font-medium
          tracking-tight @3xl:text-7xl
          @5xl:text-8xl">
          {title}
        </h1>

        <p className="mt-6 max-w-2xl
          line-clamp-3 text-base
          leading-relaxed text-white/85">
          {description}
        </p>

        <HeroActions prefix={props.prefix} light />

      </div>
    </section>
  );
}
