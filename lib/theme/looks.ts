// Ready-made themes: each sets the fonts, corners and layout in one click and
// picks one of the palettes suggested from the dealer's logo.
import type { Theme } from "@/lib/validation/dealer-settings";

export type Look = {
  name: string;
  note: string;
  palette: string; // the name of a palette from suggestPalettes
  font: Theme["font"];
  headingFont: NonNullable<Theme["headingFont"]>;
  radius: Theme["radius"];
  heroLayout: Theme["heroLayout"];
  cardStyle: Theme["cardStyle"];
};

export const LOOKS: Look[] = [
  {
    name: "Modern",
    note: "Clean and light.",
    palette: "Clean light",
    font: "sans",
    headingFont: "match",
    radius: "md",
    heroLayout: "split",
    cardStyle: "outline",
  },
  {
    name: "Showroom",
    note: "Dark with bold headings.",
    palette: "Dark showroom",
    font: "sans",
    headingFont: "display",
    radius: "sm",
    heroLayout: "split",
    cardStyle: "shadow",
  },
  {
    name: "Classic",
    note: "Soft colour and serif headings.",
    palette: "Soft tint",
    font: "sans",
    headingFont: "serif",
    radius: "sm",
    heroLayout: "centered",
    cardStyle: "outline",
  },
  {
    name: "Friendly",
    note: "Round shapes and soft shadows.",
    palette: "Clean light",
    font: "rounded",
    headingFont: "match",
    radius: "lg",
    heroLayout: "centered",
    cardStyle: "shadow",
  },
  {
    name: "Bold",
    note: "Black, square and strong.",
    palette: "Black and brand",
    font: "sans",
    headingFont: "display",
    radius: "none",
    heroLayout: "compact",
    cardStyle: "flat",
  },
];
