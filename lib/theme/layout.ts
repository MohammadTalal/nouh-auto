// Turns the layout choices in a dealer's theme into class names.
import type { Theme } from "@/lib/validation/dealer-settings";

type Layout = Pick<
  Theme,
  | "headerStyle"
  | "buttonShape"
  | "buttonStyle"
  | "sectionStyle"
  | "spacing"
  | "headingStyle"
  | "headingFont"
  | "motion"
  | "headingTone"
>;

// classes for the wrapper around the public site (rules in globals.css)
export function siteClasses(theme: Layout, dark: boolean): string {
  const heading = theme.headingFont ?? (dark ? "display" : "match");
  return [
    heading !== "match" && `heading-${heading}`,
    dark && "dark style-dark",
    theme.headerStyle === "overlay" && "header-overlay",
    theme.buttonShape === "pill" && "buttons-pill",
    theme.buttonStyle === "outline" && "buttons-outline",
    theme.sectionStyle !== "bands" && `sections-${theme.sectionStyle}`,
    theme.spacing !== "normal" && `spacing-${theme.spacing}`,
    theme.headingStyle !== "bar" && `headings-${theme.headingStyle}`,
    theme.motion !== "off" && `motion-${theme.motion}`,
    theme.headingTone === "twoTone" && "headings-two-tone",
  ]
    .filter(Boolean)
    .join(" ");
}

const COLUMNS: Record<Theme["columns"], string> = {
  "2": "sm:grid-cols-2",
  "3": "sm:grid-cols-2 lg:grid-cols-3",
  "4": "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
};

// the grid for a list of car cards; wide list rows need more room each
export function carGridClass(
  theme: Pick<Theme, "columns" | "cardLayout">,
  room: "wide" | "narrow" = "wide",
): string {
  if (theme.cardLayout === "list") {
    return room === "wide" ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1";
  }
  return COLUMNS[theme.columns];
}

export type HeroSpot = Exclude<Theme["heroTextPosition"], "auto" | "below">;

// Where the headline and the search box go when the dealer placed them by hand.
// "placed" is false while both are on "auto", or in the two-halves layout,
// where the text has its own half.
export function heroPlacement(
  theme: Pick<Theme, "heroLayout" | "heroTextPosition" | "heroSearchPosition">,
) {
  const centred =
    theme.heroLayout === "centered" || theme.heroLayout === "full";
  const text =
    theme.heroTextPosition === "auto"
      ? centred
        ? "center"
        : "left"
      : theme.heroTextPosition;
  // an "auto" search box stays with the text
  const search =
    theme.heroSearchPosition === "auto" ? text : theme.heroSearchPosition;
  return {
    placed:
      theme.heroLayout !== "halves" &&
      (theme.heroTextPosition !== "auto" ||
        theme.heroSearchPosition !== "auto"),
    text,
    search,
    together: text === search,
  };
}

// a spot over the hero photo, from a tablet up; on a phone the blocks stack
export const HERO_SPOT: Record<HeroSpot, string> = {
  "top-left": "md:top-10 md:left-4",
  top: "md:top-10 md:left-1/2 md:-translate-x-1/2",
  "top-right": "md:top-10 md:right-4",
  left: "md:top-1/2 md:left-4 md:-translate-y-1/2",
  center: "md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2",
  right: "md:top-1/2 md:right-4 md:-translate-y-1/2",
  "bottom-left": "md:bottom-10 md:left-4",
  bottom: "md:bottom-10 md:left-1/2 md:-translate-x-1/2",
  "bottom-right": "md:bottom-10 md:right-4",
};

// the same spots for the small preview in the admin
export const HERO_SPOT_PREVIEW: Record<HeroSpot, string> = {
  "top-left": "top-3 left-4",
  top: "top-3 left-1/2 -translate-x-1/2",
  "top-right": "top-3 right-4",
  left: "top-1/2 left-4 -translate-y-1/2",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
  right: "top-1/2 right-4 -translate-y-1/2",
  "bottom-left": "bottom-3 left-4",
  bottom: "bottom-3 left-1/2 -translate-x-1/2",
  "bottom-right": "bottom-3 right-4",
};

// text lines up with the side of the picture it sits on
export const HERO_ALIGN: Record<HeroSpot, string> = {
  "top-left": "items-start text-left",
  left: "items-start text-left",
  "bottom-left": "items-start text-left",
  top: "items-center text-center",
  center: "items-center text-center",
  bottom: "items-center text-center",
  "top-right": "items-end text-right",
  right: "items-end text-right",
  "bottom-right": "items-end text-right",
};

export const isTopSpot = (spot: HeroSpot) => spot.startsWith("top");
