import type {
  ProfessionalTemplateProps,
} from "../../engine/template-types";

import { TemplateImage } from
  "../../components/shared/template-image";

import type { HeroSlide } from "./data";

export type HeroProps =
  ProfessionalTemplateProps & {
    prefix: string;
    onSearch?: (query: string) => void;
  };

export function HeroImage({
  slide,
  renderImage,
  className = "",
  eager = false,
}: {
  slide: HeroSlide;
  renderImage: ProfessionalTemplateProps["renderImage"];
  className?: string;
  eager?: boolean;
}) {
  return (
    <TemplateImage
      src={slide.src}
      alt={slide.alt}
      renderImage={renderImage}
      hero={eager}
      className={className}
    />
  );
}

export function HeroActions({
  prefix,
  light = false,
}: {
  prefix: string;
  light?: boolean;
}) {
  return (
    <div className="mt-7 flex flex-wrap
      justify-center gap-3">

      <a
        href={`#${prefix}-menu`}
        className="inline-flex items-center
          justify-center rounded-full
          bg-[var(--brand)] px-7 py-3.5
          text-sm font-semibold
          text-[var(--brand-ink)]
          transition hover:opacity-90"
      >
        Explore Menu
      </a>

      <a
        href={`#${prefix}-contact`}
        className={`inline-flex items-center
          justify-center rounded-full border
          px-7 py-3.5 text-sm font-semibold
          transition ${
          light
            ? "border-white/60 bg-black/30 text-white hover:bg-black/50"
            : "border-stone-300 bg-white text-stone-900 hover:bg-stone-100"
        }`}
      >
        Contact Us
      </a>
    </div>
  );
}
