"use client";

import type { CommerceCatalog } from "@/features/commerce/contract";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { applyComposition } from "./apply-composition";

import { RestaurantDesignView } from "./restaurant-design";

export function PublishedRestaurantDesign(
  props: ProfessionalTemplateProps & {
    initialProductId?: string;
    commerce?: CommerceCatalog;
    menuOnly?: boolean;
    publicNavigation?: boolean;
  }
) {
  const snapshot = props.content.professional_composition;

  if (!snapshot) return null;

  const personalized = applyComposition(
    props,
    snapshot.option,
    snapshot.customization
  );

  return (
    <RestaurantDesignView
      key={`${snapshot.version}-${snapshot.option.design_id}`}
      {...personalized.props}
      design={personalized.design}
      initialProductId={props.initialProductId}
      commerce={props.commerce}
      menuOnly={props.menuOnly}
      publicNavigation={props.publicNavigation}
    />
  );
}
