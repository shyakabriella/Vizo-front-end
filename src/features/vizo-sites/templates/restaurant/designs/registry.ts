import type { HeroKey } from
  "../../../component-library/heroes/registry";

export type RestaurantDesign = {
  id: string;
  name: string;
  description: string;
  hero: HeroKey;
  primary: string;
  background: string;
  foreground: string;
  surface: string;
  border: string;
  muted: string;
};

export const restaurantDesigns = [
  {
    id: "cafe-modern",
    name: "Cafe Modern",
    description: "Warm and welcoming cafe experience",
    hero: "fullscreen-slider",
    primary: "#765039",
    background: "#FAF7F2",
    foreground: "#30251E",
    surface: "#FFFFFF",
    border: "#E8DED2",
    muted: "#79695D",
  },
  {
    id: "food-express",
    name: "Food Express",
    description: "Modern interactive food storefront",
    hero: "promotional-carousel",
    primary: "#BB282E",
    background: "#F7F7F8",
    foreground: "#242124",
    surface: "#FFFFFF",
    border: "#E7E5E5",
    muted: "#70696A",
  },
  {
    id: "elegant-dining",
    name: "Elegant Dining",
    description: "Premium cinematic dining experience",
    hero: "cinematic",
    primary: "#D1B17C",
    background: "#171613",
    foreground: "#F8F3E8",
    surface: "#22201C",
    border: "#3B372F",
    muted: "#C0B8A7",
  },
  {
    id: "urban-cafe",
    name: "Urban Cafe",
    description: "Creative contemporary bento design",
    hero: "bento-grid",
    primary: "#315A42",
    background: "#F1F3E9",
    foreground: "#243A2C",
    surface: "#FFFFFF",
    border: "#D9E2D4",
    muted: "#647768",
  },
  {
    id: "minimal-cafe",
    name: "Minimal Cafe",
    description: "Clean editorial and minimalist style",
    hero: "centered-creative",
    primary: "#252525",
    background: "#FFFFFF",
    foreground: "#242424",
    surface: "#F8F8F6",
    border: "#E5E5E0",
    muted: "#707070",
  },
  {
    id: "catering-pro",
    name: "Catering Pro",
    description: "Professional catering and events website",
    hero: "parallax",
    primary: "#76513C",
    background: "#F9F5EE",
    foreground: "#362B24",
    surface: "#FFFFFF",
    border: "#E7DBCE",
    muted: "#78695C",
  },
] as const satisfies readonly RestaurantDesign[];

export type RestaurantDesignKey =
  typeof restaurantDesigns[number]["id"];
