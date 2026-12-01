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
