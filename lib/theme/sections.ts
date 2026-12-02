// Home page section backgrounds (Settings, Branding): the theme's own, one
// colour, or two colours that take turns. A section can set its own. Pure.
import { ensureContrast, paletteVars } from "./palette";
import type { HomeSections, Theme } from "@/lib/validation/dealer-settings";

export type SectionSurface = {
  background: string;
  // the CSS variables that make text, cards and borders readable on it
  vars: Record<string, string>;
  dark: boolean;
};

// only the colours of the surface; the dealer's brand and accent stay as they are
const SURFACE_KEYS = [
  "--heading-accent",
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--accent",
  "--accent-foreground",
  "--muted",
  "--muted-foreground",
  "--border",
  "--input",
  "--ring",
];

export function surfaceFor(background: string, brand: string): SectionSurface {
  const { vars, dark } = paletteVars({ brand, background });
  // the two-tone heading word keeps reading on this section's own colour
  vars["--heading-accent"] = ensureContrast(brand, background, 3);
  return {
    background,
    vars: Object.fromEntries(SURFACE_KEYS.map((key) => [key, vars[key]])),
    dark,
  };
}

// The background of the section at this place among the shown sections below
// the hero (0 is the first); null keeps the theme's own look.
export function sectionSurface(
  theme: Pick<
    Theme,
    "brand" | "sectionBackground" | "sectionColourA" | "sectionColourB"
  >,
  place: number,
  own?: string,
): SectionSurface | null {
  if (own) return surfaceFor(own, theme.brand);
  const first = theme.sectionColourA;
  if (theme.sectionBackground === "theme" || !first) return null;
  const second = theme.sectionColourB ?? first;
  const colour =
    theme.sectionBackground === "alternate" && place % 2 === 1 ? second : first;
  return surfaceFor(colour, theme.brand);
}

// the shown sections below the hero, each with its background
export function sectionSurfaces(
  theme: Parameters<typeof sectionSurface>[0],
  sections: HomeSections,
) {
  let place = 0;
  return sections
    .filter((section) => section.enabled)
    .map((section) => {
      if (section.key === "hero") return { ...section, surface: null };
      return {
        ...section,
        surface: sectionSurface(theme, place++, section.background),
      };
    });
}
