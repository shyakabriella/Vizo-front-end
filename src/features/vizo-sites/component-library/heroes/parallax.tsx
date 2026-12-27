"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { buildHeroData } from "./data";

import {
  HeroImage,
  HeroActions,
  type HeroProps,
} from "./shared";

export function ParallaxHero(props: HeroProps) {

  const root = useRef<HTMLElement>(null);

  const [offset, setOffset] = useState(0);

  const { title, description, cover } =
    buildHeroData(props);

  useEffect(() => {
    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let frame = 0;

    const update = () => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        if (motion.matches || !root.current) {
          setOffset(0);
          return;
        }

        const rect =
          root.current.getBoundingClientRect();

        if (
          rect.bottom < 0 ||
          rect.top > window.innerHeight
        ) return;

        setOffset(
          Math.max(-60, Math.min(60, -rect.top * 0.12))
        );
      });
    };

    window.addEventListener(
      "scroll", update,
      { passive: true, capture: true }
    );

    motion.addEventListener("change", update);

    update();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(
        "scroll", update, true
      );
      motion.removeEventListener(
        "change", update
      );
    };
  }, []);

  return (
    <section
      ref={root}
      id={`${props.prefix}-home`}
      className="relative h-[560px]
        overflow-hidden bg-stone-950
        @3xl:h-[700px]">

      <div
        className="absolute -inset-y-20 inset-x-0"
        style={{
          transform: `translateY(${offset}px)`
        }}
      >
        <HeroImage
          slide={cover}
          renderImage={props.renderImage}
          eager
          className="h-full w-full"
        />
      </div>

      <div className="absolute inset-0 bg-black/55" />

      <div className="absolute inset-0
        flex flex-col items-center
        justify-center px-8 text-center
        text-white">

        <span className="mb-4 text-sm
          uppercase tracking-[0.25em]">
          Discover
        </span>

        <h1 className="max-w-5xl font-serif
          text-5xl font-semibold
          @3xl:text-7xl">
          {title}
        </h1>

        <p className="mt-5 max-w-xl line-clamp-3
          text-base leading-relaxed">
          {description}
        </p>

        <HeroActions prefix={props.prefix} light />

      </div>
    </section>
  );
}
