import {
  offeringsFor,
  formatPrice,
} from "../../../content";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { TemplateImage } from
  "../../../components/shared/template-image";

import type { RestaurantDesign } from "./registry";

import {
  productGridStyle,
  responsiveGridClass,
  productImageClass,
} from "../../../product-layout";


type Props = ProfessionalTemplateProps & {
  design: RestaurantDesign;
  prefix: string;
};

export function DesignAbout({
  content,
  source,
  renderImage,
  design,
  prefix,
}: Props) {
  const about =
    content.professional_customization?.about ||
    content.business.description;

  const cover = source(content.hero_media?.secondary) ||
    content.gallery
      .map(item => source(item.url))
      .find(Boolean) || null;

  return (
    <section
      id={`${prefix}-about`}
      className="mx-auto max-w-7xl
        px-4 py-8 @2xl:px-6 @4xl:px-10 @4xl:py-12">

      {about && (
        <div className={`grid min-w-0 gap-5 @4xl:gap-8
          rounded-3xl bg-[var(--site-surface)]
          p-4 @2xl:p-6 @4xl:p-8 ${
          cover && design.id !== "minimal-cafe"
            ? "@4xl:grid-cols-2"
            : ""
        }`}>

          <div className="flex flex-col
            justify-center">

            <span className="text-xs uppercase
              tracking-[0.2em]
              text-[var(--site-muted)]">
              Our story
            </span>

            <h2 className="mt-4 font-serif
              text-2xl @2xl:text-3xl @4xl:text-4xl">
              About {content.business.name}
            </h2>

            <p className="mt-5 whitespace-pre-line
              break-words text-sm leading-relaxed @4xl:text-base
              text-[var(--site-muted)]">
              {about}
            </p>

            <a
              href={`#${prefix}-contact`}
              className="mt-6 self-start border-b
                border-current pb-1 text-sm
                font-semibold">
              Visit us
            </a>

          </div>

          {cover && design.id !== "minimal-cafe" && (
            <TemplateImage
              src={cover}
              alt={content.business.name}
              renderImage={renderImage}
              className="aspect-[4/3] rounded-2xl"
            />
          )}

        </div>
      )}

    </section>
  );
}

export function DesignServices(props: Props) {
  const {
    content,
    source,
    renderImage,
    prefix,
  } = props;

  const services = offeringsFor(content, "services");

  const layout =
    content.professional_customization?.product_layout;


  if (!services.length) return null;

  return (
    <section
      id={`${prefix}-services`}
      className="mx-auto w-full min-w-0 max-w-7xl
        px-4 py-8 @2xl:px-6 @4xl:px-10 @4xl:py-12"
    >
      <div className="mb-6">

        <p className="text-[11px] font-medium
          uppercase tracking-[0.18em]
          text-[var(--site-muted)]">
          More from {content.business.name}
        </p>

        <h2 className="mt-2 break-words font-serif
          text-2xl @2xl:text-3xl @4xl:text-4xl">
          Our services
        </h2>

      </div>

      <div className="@container">

        <div
          data-service-grid
          style={
            layout
              ? productGridStyle(layout, true)
              : undefined
          }
          className={
            layout
              ? `${responsiveGridClass} items-start`
              : "grid min-w-0 grid-cols-1 items-start gap-4 @xl:grid-cols-2 @4xl:grid-cols-3 @4xl:gap-5"
          }
        >

          {services.map(item => {
            const photo = source(item.image_url);

            const description =
              item.description ||
              item.short_description ||
              "";

            const summary =
              item.short_description ||
              item.description ||
              "";

            const price = formatPrice(
              item,
              content.business.currency,
              content.website.language
            );

            return (
              <article
                key={item.public_id}
                className="flex min-w-0 flex-col
                  overflow-hidden rounded-2xl
                  border border-[var(--site-border)]
                  bg-[var(--site-surface)]"
              >

                {photo && (
                  <TemplateImage
                    src={photo}
                    alt={item.name}
                    renderImage={renderImage}
                    className={`w-full shrink-0
                      [&_img]:object-cover ${
                        layout
                          ? productImageClass(layout)
                          : "aspect-[4/3]"
                      }`}
                  />
                )}

                <div className="flex min-w-0
                  flex-1 flex-col p-4 @4xl:p-5">

                  <h3 className="break-words
                    text-lg font-semibold leading-snug">
                    {item.name}
                  </h3>

                  {summary && (
                    <p className="mt-2 line-clamp-3
                      break-words text-sm leading-relaxed
                      text-[var(--site-muted)]">
                      {summary}
                    </p>
                  )}

                  {price && (
                    <strong className="mt-3
                      break-words text-base">
                      {price}
                    </strong>
                  )}

                  {description && (
                    <details className="mt-3 min-w-0">

                      <summary className="cursor-pointer
                        text-sm font-semibold
                        text-[var(--site-text)]
                        underline underline-offset-4">
                        View details
                      </summary>

                      <p className="mt-3 whitespace-pre-line
                        break-words text-sm leading-relaxed
                        text-[var(--site-muted)]">
                        {description}
                      </p>

                    </details>
                  )}

                  <div className="mt-auto pt-4">

                    <a
                      href={`#${prefix}-contact`}
                      className="inline-flex max-w-full
                        items-center justify-center
                        rounded-lg bg-[var(--brand)]
                        px-4 py-2.5 text-center
                        text-xs font-semibold
                        text-[var(--brand-ink)]"
                    >
                      Request information
                    </a>

                  </div>

                </div>

              </article>
            );
          })}

        </div>

      </div>

    </section>
  );
}

export function DesignGallery(props: Props) {
  const { content, source, renderImage, design } = props;

  const photos = content.gallery.flatMap(item => {
    const src = source(item.url);

    return src ? [{ ...item, src }] : [];
  });

  if (!photos.length) return null;

  return (
    <section className="mx-auto max-w-7xl
      px-4 py-8 @2xl:px-6 @4xl:px-10 @4xl:py-12">

      <h2 className="mb-8 font-serif
        text-2xl @2xl:text-3xl @4xl:text-4xl">
        Our gallery
      </h2>

      <div className={`grid gap-4 ${
        design.id === "urban-cafe"
          ? "grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4"
          : "grid-cols-2 @3xl:grid-cols-3"
      }`}>

        {photos.map((item, index) => (
          <figure
            key={item.public_id}
            className={`min-w-0 ${
              design.id === "urban-cafe" &&
              index % 5 === 0
                ? "@3xl:col-span-2"
                : ""
            }`}>

            <TemplateImage
              src={item.src}
              alt={item.alt_text || item.name || ""}
              renderImage={renderImage}
              className={`aspect-[4/3] ${
                design.id === "minimal-cafe"
                  ? "rounded-none"
                  : "rounded-2xl"
              }`}
            />

            {item.caption && (
              <figcaption className="mt-2
                break-words text-xs text-[var(--site-muted)]">
                {item.caption}
              </figcaption>
            )}

          </figure>
        ))}

      </div>
    </section>
  );
}

export function DesignFaq({ content }: Props) {
  if (!content.faqs.length) return null;

  return (
    <section className="mx-auto max-w-4xl
      px-4 py-8 @2xl:px-6 @4xl:py-12">

      <h2 className="mb-8 font-serif
        text-2xl @2xl:text-3xl">
        Frequently asked questions
      </h2>

      <div className="space-y-3">

        {content.faqs.map(faq => (
          <details
            key={faq.public_id}
            className="rounded-xl border
              border-[var(--site-border)]
              bg-[var(--site-surface)] p-5">

            <summary className="cursor-pointer
              font-medium">
              {faq.question || faq.title}
            </summary>

            <p className="mt-4 whitespace-pre-line
              break-words text-sm leading-relaxed
              text-[var(--site-muted)]">
              {faq.answer}
            </p>

          </details>
        ))}

      </div>
    </section>
  );
}
