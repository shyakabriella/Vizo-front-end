import { z } from "zod";
import type { CSSProperties } from "react";

export const productLayoutSchema = z.strictObject({
  desktop: z.number().int().min(1).max(6),
  tablet: z.number().int().min(1).max(4),
  mobile: z.number().int().min(1).max(2),
  services: z.number().int().min(1).max(6),
  description_lines: z.number().int().min(0).max(3),

  image_ratio: z.enum(["1:1", "4:3", "16:9"]),

  navigation: z.enum(["sidebar", "horizontal"]),

  spacing: z.enum(["compact", "normal", "spacious"]),

  show_prices: z.boolean(),
});

export type ProductLayout =
  z.infer<typeof productLayoutSchema>;

export const defaultProductLayout: ProductLayout = {
  desktop: 4,
  tablet: 3,
  mobile: 2,
  services: 3,
  description_lines: 2,
  image_ratio: "4:3",
  navigation: "horizontal",
  spacing: "compact",
  show_prices: true,
};

export const responsiveGridClass =
  "grid min-w-0 " +
  "[--card-width:var(--mobile-card)] " +
  "@xl:[--card-width:var(--tablet-card)] " +
  "@3xl:[--card-width:var(--desktop-card)]";

export function productGridStyle(
  layout: ProductLayout,
  services = false
): CSSProperties {
  const gap =
    layout.spacing === "compact"
      ? 12
      : layout.spacing === "spacious"
        ? 24
        : 16;

  const desktop =
    services ? layout.services : layout.desktop;

  const tablet =
    services
      ? Math.min(layout.services, layout.tablet)
      : layout.tablet;

  const mobile =
    services
      ? Math.min(layout.services, layout.mobile)
      : layout.mobile;

  const width = (count: number) =>
    `calc((100% - ${gap * (count - 1)}px) / ${count})`;

  return {
    "--mobile-card": width(mobile),
    "--tablet-card": width(tablet),
    "--desktop-card": width(desktop),

    gridTemplateColumns:
      "repeat(auto-fill, minmax(min(100%, max(145px, calc(var(--card-width) - 0.1px))), 1fr))",

    gap: `${gap}px`,
  } as CSSProperties;
}

export function productImageClass(
  layout: ProductLayout
) {
  switch (layout.image_ratio) {
    case "1:1":
      return "aspect-square";

    case "16:9":
      return "aspect-video";

    default:
      return "aspect-[4/3]";
  }
}

export function productDescriptionClass(
  layout: ProductLayout
) {
  switch (layout.description_lines) {
    case 0:
      return "hidden";

    case 1:
      return "line-clamp-1";

    case 3:
      return "line-clamp-3";

    default:
      return "line-clamp-2";
  }
}
