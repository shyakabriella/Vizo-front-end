"use client";

import { buildHeroData } from "./data";
import { AnimatedSlider } from "./animated-slider";
import { CinematicHero } from "./cinematic";
import { BentoGridHero } from "./bento-grid";
import { ParallaxHero } from "./parallax";
import { CenteredCreativeHero } from "./centered-creative";
import { ProductShowcaseHero } from "./product-showcase";
import { SearchFocusedHero } from "./search-focused";

import type { HeroKey } from "./registry";
import type { HeroProps } from "./shared";

export function HeroRenderer({
  hero,
  ...props
}: HeroProps & { hero: HeroKey }) {

  const data = buildHeroData(props);

  switch (hero) {

    case "fullscreen-slider":
      return <AnimatedSlider
        {...props}
        slides={data.slides}
        variant="fullscreen"
      />;

    case "promotional-carousel":
      return <AnimatedSlider
        {...props}
        slides={data.products.length
          ? data.products : data.slides}
        variant="promotional"
      />;

    case "cinematic":
      return <CinematicHero {...props} />;

    case "bento-grid":
      return <BentoGridHero {...props} />;

    case "parallax":
      return <ParallaxHero {...props} />;

    case "centered-creative":
      return <CenteredCreativeHero {...props} />;

    case "product-showcase":
      return <ProductShowcaseHero {...props} />;

    case "search-focused":
      return <SearchFocusedHero {...props} />;
  }
}
