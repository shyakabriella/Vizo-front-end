export const heroRegistry = [
  {
    id: "fullscreen-slider",
    name: "Fullscreen Slideshow",
    description: "Immersive sliding photographs",
    minimumImages: 2,
  },
  {
    id: "promotional-carousel",
    name: "Promotional Carousel",
    description: "Featured products and prices",
    minimumImages: 1,
  },
  {
    id: "cinematic",
    name: "Cinematic Hero",
    description: "Full-width photography",
    minimumImages: 1,
  },
  {
    id: "bento-grid",
    name: "Bento Grid",
    description: "Creative photography grid",
    minimumImages: 3,
  },
  {
    id: "parallax",
    name: "Parallax Hero",
    description: "Layered moving photography",
    minimumImages: 1,
  },
  {
    id: "centered-creative",
    name: "Centered Creative",
    description: "Large editorial typography",
    minimumImages: 1,
  },
  {
    id: "product-showcase",
    name: "Product Showcase",
    description: "Interactive featured products",
    minimumImages: 1,
  },
  {
    id: "search-focused",
    name: "Search Hero",
    description: "Discover products directly",
    minimumImages: 1,
  },
] as const;

export type HeroKey =
  typeof heroRegistry[number]["id"];
