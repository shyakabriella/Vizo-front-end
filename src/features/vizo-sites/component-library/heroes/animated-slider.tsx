"use client";

import {
  useEffect,
  useState,
} from "react";

import useEmblaCarousel from
  "embla-carousel-react";

import Autoplay from
  "embla-carousel-autoplay";

import type { HeroSlide } from "./data";

import {
  HeroImage,
  HeroActions,
  type HeroProps,
} from "./shared";

type Props = HeroProps & {
  slides: HeroSlide[];
  variant: "fullscreen" | "promotional";
};

export function AnimatedSlider({
  slides,
  prefix,
  renderImage,
  variant,
}: Props) {

  const [autoplay] = useState(() =>
    Autoplay({
      delay: 5000,
      playOnInit: false,
      stopOnInteraction: true,
      stopOnMouseEnter: true,
      stopOnFocusIn: true,
    })
  );

  const [viewport, api] = useEmblaCarousel(
    { loop: slides.length > 1 },
    [autoplay]
  );

  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!api) return;

    const update = () => {
      setActive(api.selectedScrollSnap());
      setPlaying(autoplay.isPlaying());
    };

    const plugin = autoplay;

    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const motionChanged = () => {
      if (motion.matches) plugin.stop();
      update();
    };

    api.on("select", update);
    api.on("reInit", update);
    api.on("autoplay:play", update);
    api.on("autoplay:stop", update);

    motion.addEventListener(
      "change", motionChanged
    );

    if (!motion.matches && slides.length > 1) {
      plugin.play();
    }

    update();

    return () => {
      api.off("select", update);
      api.off("reInit", update);
      api.off("autoplay:play", update);
      api.off("autoplay:stop", update);

      motion.removeEventListener(
        "change", motionChanged
      );

      plugin.stop();
    };
  }, [api, slides.length, autoplay]);

  const promotional = variant === "promotional";

  return (
    <section
      id={`${prefix}-home`}
      aria-label="Featured slideshow"
      aria-roledescription="carousel"
      className="relative overflow-hidden bg-stone-950"
    >

      <div ref={viewport} className="overflow-hidden">
        <div className="flex touch-pan-y">

          {slides.map((slide, index) => (
            <div
              key={slide.id}
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}`}
              className="relative min-w-0 flex-[0_0_100%]"
            >

              <HeroImage
                slide={slide}
                renderImage={renderImage}
                eager={index === 0}
                className={`w-full ${
                  promotional
                    ? "h-[480px] @3xl:h-[540px]"
                    : "h-[560px] @3xl:h-[680px]"
                }`}
              />

              <div className="absolute inset-0
                bg-gradient-to-r from-black/85
                via-black/55 to-black/20" />

              <div className={`absolute inset-0
                flex flex-col justify-center
                px-7 pb-20 text-white
                @3xl:px-16 @5xl:px-24 ${
                  promotional
                    ? "items-start text-left"
                    : "items-center text-center"
                }`}>

                <span className="mb-5 rounded-full
                  border border-white/30
                  bg-black/30 px-4 py-2
                  text-xs font-semibold
                  uppercase tracking-[0.18em]">
                  {promotional
                    ? "Featured selection"
                    : "Welcome"}
                </span>

                <h1 className="max-w-4xl
                  break-words font-serif
                  text-4xl font-semibold
                  leading-tight @3xl:text-6xl
                  @5xl:text-7xl">
                  {slide.title}
                </h1>

                {slide.description && (
                  <p className="mt-5 line-clamp-3
                    max-w-xl text-sm
                    leading-relaxed text-white/90
                    @3xl:text-lg">
                    {slide.description}
                  </p>
                )}

                {slide.price && (
                  <strong className="mt-5 text-2xl
                    font-bold @3xl:text-4xl">
                    {slide.price}
                  </strong>
                )}

                <HeroActions
                  prefix={prefix}
                  light
                />
              </div>

            </div>
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-0
          flex flex-wrap items-center
          justify-between gap-3
          bg-black/35 px-5 py-4
          text-white @3xl:px-12">

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => {
                autoplay.stop();
                api?.scrollPrev();
              }}
              className="size-10 rounded-full
                border border-white/40 text-xl
                hover:bg-white/20"
            >
              ‹
            </button>

            <button
              type="button"
              aria-label="Next slide"
              onClick={() => {
                autoplay.stop();
                api?.scrollNext();
              }}
              className="size-10 rounded-full
                border border-white/40 text-xl
                hover:bg-white/20"
            >
              ›
            </button>
          </div>

          <div className="flex items-center gap-1">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                aria-current={active === index}
                onClick={() => {
                  autoplay.stop();
                  api?.scrollTo(index);
                }}
                className="flex size-6
                  items-center justify-center"
              >
                <span className={`h-2 rounded-full
                  transition-all ${
                  active === index
                    ? "w-5 bg-white"
                    : "w-2 bg-white/40"
                }`} />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const plugin = autoplay;

              if (plugin.isPlaying()) {
                plugin.stop();
              } else if (!window.matchMedia(
                "(prefers-reduced-motion: reduce)"
              ).matches) {
                plugin.play();
              }
            }}
            className="rounded-full border
              border-white/40 px-4 py-2
              text-xs font-medium"
          >
            {playing ? "Pause" : "Play"}
          </button>

        </div>
      )}

    </section>
  );
}
