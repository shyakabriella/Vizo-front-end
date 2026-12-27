import {
  offeringsFor,
  formatPrice,
} from "../../content";

import type {
  ProfessionalTemplateProps,
} from "../../engine/template-types";

export type HeroSlide = {
  id: string;
  src: string | null;
  title: string;
  description: string;
  alt: string;
  price?: string | null;
};

export function buildHeroData({
  content,
  source,
}: ProfessionalTemplateProps) {

  const title =
    content.professional_customization?.heading ||
    content.design?.heading ||
    content.business.name;

  const description =
    content.professional_customization?.description ||
    content.design?.description ||
    content.business.description ||
    "";

  const images = new Map<string, HeroSlide>();

  function add(
    id: string,
    url: string | null | undefined,
    alt: string,
  ) {
    const src = source(url);

    if (!src || images.has(src)) return;

    images.set(src, {
      id,
      src,
      title,
      description,
      alt,
    });
  }

  add(
    "primary",
    content.hero_media?.primary,
    content.design?.alt || title
  );

  add(
    "cover",
    content.branding.cover_image,
    title
  );

  add(
    "secondary",
    content.hero_media?.secondary,
    title
  );

  for (const item of content.gallery) {
    add(
      item.public_id,
      item.url,
      item.alt_text || item.name || title
    );
  }

  const products: HeroSlide[] =
    offeringsFor(content, "menu")
      .flatMap(item => {
        const src = source(item.image_url);

        if (!src) return [];

        return [{
          id: item.public_id,
          src,
          title: item.name,
          description:
            item.short_description ||
            item.description ||
            "",
          alt: item.name,
          price: formatPrice(
            item,
            content.business.currency,
            content.website.language
          ),
        }];
      })
      .slice(0, 8);

  for (const product of products) {
    if (images.size >= 8) break;

    if (product.src && !images.has(product.src)) {
      images.set(product.src, product);
    }
  }

  const slides = [...images.values()].slice(0, 8);

  if (!slides.length) {
    slides.push({
      id: "fallback",
      src: null,
      title,
      description,
      alt: title,
    });
  }

  return {
    title,
    description,
    slides,
    products,
    cover: slides[0],
  };
}
