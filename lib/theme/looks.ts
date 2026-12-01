// Ready-made themes: each sets the fonts, corners and layout in one click and
// picks one of the palettes suggested from the dealer's logo.
import type { Theme } from "@/lib/validation/dealer-settings";

// everything about the look except the colours
export type LookFields = Pick<
  Theme,
  | "font"
  | "radius"
  | "heroLayout"
  | "cardStyle"
  | "headerStyle"
  | "cardLayout"
  | "columns"
  | "buttonShape"
  | "buttonStyle"
  | "sectionStyle"
  | "spacing"
> & { headingFont: NonNullable<Theme["headingFont"]> };

export type Look = LookFields & {
  name: string;
  note: string;
  palette: string; // the name of a palette from suggestPalettes
};

const BASE: LookFields = {
  font: "sans",
  headingFont: "match",
  radius: "md",
  heroLayout: "split",
  cardStyle: "outline",
  headerStyle: "standard",
  cardLayout: "standard",
  columns: "3",
  buttonShape: "match",
  buttonStyle: "filled",
  sectionStyle: "bands",
  spacing: "normal",
};

const look = (
  name: string,
  note: string,
  palette: string,
  fields: Partial<LookFields>,
): Look => ({ name, note, palette, ...BASE, ...fields });

// the look fields of a saved theme; an unset heading font follows the style
export function lookFields(theme: Theme, dark: boolean): LookFields {
  return {
    font: theme.font,
    headingFont: theme.headingFont ?? (dark ? "display" : "match"),
    radius: theme.radius,
    heroLayout: theme.heroLayout,
    cardStyle: theme.cardStyle,
    headerStyle: theme.headerStyle,
    cardLayout: theme.cardLayout,
    columns: theme.columns,
    buttonShape: theme.buttonShape,
    buttonStyle: theme.buttonStyle,
    sectionStyle: theme.sectionStyle,
    spacing: theme.spacing,
  };
}

export const LOOKS: Look[] = [
  look("Modern", "Clean and light.", "Clean light", {}),
  look("Showroom", "Dark with bold headings.", "Dark showroom", {
    headingFont: "display",
    radius: "sm",
    cardStyle: "shadow",
  }),
  look("Classic", "Soft colour and serif headings.", "Soft tint", {
    headingFont: "serif",
    radius: "sm",
    heroLayout: "centered",
  }),
  look("Friendly", "Round shapes and soft shadows.", "Clean light", {
    font: "rounded",
    radius: "lg",
    heroLayout: "centered",
    cardStyle: "shadow",
  }),
  look("Bold", "Black, square and strong.", "Black and brand", {
    headingFont: "display",
    radius: "none",
    heroLayout: "compact",
    cardStyle: "flat",
  }),
  look("Cinema", "Full-screen top with a see-through menu.", "Dark showroom", {
    headingFont: "display",
    radius: "sm",
    heroLayout: "full",
    headerStyle: "overlay",
    cardStyle: "shadow",
    cardLayout: "overlay",
    sectionStyle: "plain",
    spacing: "airy",
  }),
  look("Magazine", "Serif headings and lots of space.", "Cream", {
    headingFont: "serif",
    radius: "none",
    heroLayout: "halves",
    headerStyle: "centered",
    cardStyle: "flat",
    columns: "2",
    buttonStyle: "outline",
    sectionStyle: "plain",
    spacing: "airy",
  }),
  look("Marketplace", "Search first, many cars per row.", "Clean light", {
    radius: "sm",
    heroLayout: "search",
    cardLayout: "compact",
    columns: "4",
    spacing: "compact",
  }),
  look("Luxury", "Dark, quiet and elegant.", "Midnight", {
    headingFont: "serif",
    radius: "none",
    heroLayout: "full",
    headerStyle: "overlay",
    cardStyle: "flat",
    cardLayout: "overlay",
    columns: "2",
    buttonStyle: "outline",
    sectionStyle: "plain",
    spacing: "airy",
  }),
  look("Sport", "Slanted shapes and heavy capitals.", "Black and brand", {
    headingFont: "display",
    radius: "none",
    cardStyle: "shadow",
    sectionStyle: "slanted",
  }),
  look("Minimal", "Black on white, thin lines.", "Clean light", {
    radius: "none",
    heroLayout: "centered",
    headerStyle: "centered",
    cardStyle: "flat",
    buttonStyle: "outline",
    sectionStyle: "plain",
    spacing: "airy",
  }),
  look("Family", "Warm colours and round buttons.", "Cream", {
    font: "rounded",
    radius: "lg",
    heroLayout: "centered",
    cardStyle: "shadow",
    buttonShape: "pill",
  }),
  look("Local", "Simple, with cars in wide rows.", "Soft tint", {
    heroLayout: "compact",
    cardLayout: "list",
    spacing: "compact",
  }),
  look("Split", "Colour on one side, photo on the other.", "Clean light", {
    heroLayout: "halves",
    cardStyle: "shadow",
    buttonShape: "pill",
  }),
  look("Showcase", "Large car photos lead the page.", "Black and brand", {
    radius: "lg",
    cardStyle: "flat",
    cardLayout: "overlay",
    columns: "2",
    sectionStyle: "plain",
  }),
];
