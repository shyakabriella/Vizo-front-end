import {
  defaultCustomization,
  type Customization,
} from "../../../customization-contract";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import type {
  CompositionResult,
} from "../../../composition-contract";

import {
  restaurantDesigns,
  type RestaurantDesign,
} from "./registry";

type Option = CompositionResult["options"][number];

export function applyComposition(
  props: ProfessionalTemplateProps,
  option: Option,
  customization: Customization = defaultCustomization
): {
  design: RestaurantDesign;
  props: ProfessionalTemplateProps;
} {
  const template = restaurantDesigns.find(
    item => item.id === option.design_id
  ) ?? restaurantDesigns[0];

  const featured = new Map(
    option.featured_offering_ids.map(
      (id, index) => [id, index]
    )
  );

  // Keep every offering available.
  // Only prioritize the selected featured offerings.

  const offerings = [
    ...props.content.catalog.offerings,
  ].sort((a, b) => (
    featured.get(a.public_id) ?? 10000
  ) - (
    featured.get(b.public_id) ?? 10000
  ));

  const image = Object.entries(
    props.content.media_assets ?? {}
  ).find(([, id]) =>
    id === customization.hero_image_id
  )?.[0];

  const colors = customization.background &&
    customization.foreground
    ? {
        background: customization.background,
        foreground: customization.foreground,
        surface: customization.background,
        muted: customization.foreground,
        border: customization.foreground,
      }
    : {};

  return {
    design: {
      ...template,
      ...colors,
      primary: customization.primary ?? template.primary,
      hero: option.hero_id,
    },

    props: {
      ...props,

      content: {
        ...props.content,

        professional_customization: customization,

        hero_media: {
          primary: image ?? props.content.hero_media?.primary ?? null,
          secondary: props.content.hero_media?.secondary ?? null,
        },

        catalog: {
          ...props.content.catalog,
          offerings,
        },
      },
    },
  };
}
