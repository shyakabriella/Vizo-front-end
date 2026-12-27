import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { TemplateImage } from
  "../../../components/shared/template-image";

export function RestaurantHero({
  content,
  source,
  renderImage,
  prefix,
}: ProfessionalTemplateProps & { prefix: string }) {

  const cover =
    source(content.hero_media?.primary) ||
    source(content.branding.cover_image) ||
    content.gallery.map(item => source(item.url)).find(Boolean) ||
    content.catalog.offerings
      .map(item => source(item.image_url)).find(Boolean) ||
    null;

  const description =
    content.design?.description ||
    content.business.description ||
    "";

  const intro = description.length > 210
    ? description.slice(0, 207).trimEnd() + "..."
    : description;

  return (
    <section
      id={`${prefix}-home`}
      className="mx-auto max-w-7xl px-4 py-6 @3xl:px-8"
    >
      <div className="grid overflow-hidden rounded-3xl
        bg-stone-100 @3xl:grid-cols-2">

        <div className="flex flex-col justify-center
          px-6 py-10 @3xl:px-12 @5xl:px-16">

          <div className="mb-5 flex items-center gap-2
            text-xs font-semibold uppercase
            tracking-[0.2em] text-stone-600">
            <span className="h-0.5 w-8
              bg-[var(--brand)]" />
            {content.business.type || "Food & Drinks"}
          </div>

          <h1 className="font-serif text-4xl
            font-semibold leading-tight
            tracking-tight text-stone-900
            @3xl:text-5xl @5xl:text-6xl">
            {content.design?.heading ||
              `Welcome to ${content.business.name}`}
          </h1>

          <p className="mt-5 max-w-lg text-base
            leading-relaxed text-stone-600">
            {intro}
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={`#${prefix}-menu`}
              className="rounded-full bg-[var(--brand)]
                px-7 py-3.5 text-sm font-semibold
                text-[var(--brand-ink)]"
            >
              Discover our menu
            </a>

            <a
              href={`#${prefix}-contact`}
              className="rounded-full border
                border-stone-300 bg-white px-7
                py-3.5 text-sm font-semibold
                text-stone-800"
            >
              Visit us
            </a>
          </div>
        </div>

        <TemplateImage
          src={cover}
          alt={content.design?.alt ||
            content.business.name}
          renderImage={renderImage}
          hero
          className="aspect-[5/4] min-h-64
            @3xl:aspect-auto @3xl:min-h-[440px]"
        />
      </div>
    </section>
  );
}
