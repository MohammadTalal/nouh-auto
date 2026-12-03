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
  | "heroTint"
  | "headingStyle"
  | "topBar"
  | "footerStyle"
  | "visitContent"
  | "visitMapPlace"
  | "visitMapSize"
  | "footerTone"
  | "footerHours"
  | "footerSocials"
  | "footerAddressBar"
  | "filterStyle"
  | "filterPlace"
  | "topBarContent"
  | "topBarAlign"
  | "cardRatio"
  | "heroPosition"
  | "heroTextPosition"
  | "heroSearchPosition"
  | "menuStyle"
  | "floatingDock"
  | "headingTone"
  | "bodyStyleLook"
  | "featuredLayout"
  | "reviewsLayout"
  | "aboutStyle"
  | "inventoryView"
  | "carPageLayout"
> & {
  headingFont: NonNullable<Theme["headingFont"]>;
  // null: the built-in shade over the top photo
  heroTintOpacity: number | null;
  // null: fully solid headline text
  heroTextOpacity: number | null;
  // null: a fully solid search box
  heroSearchOpacity: number | null;
};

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
  heroTint: "dark",
  headingStyle: "bar",
  topBar: "show",
  footerStyle: "columns",
  visitContent: "all",
  visitMapPlace: "right",
  visitMapSize: "normal",
  footerTone: "secondary",
  footerHours: "hide",
  footerSocials: "text",
  footerAddressBar: "hide",
  filterStyle: "list",
  filterPlace: "left",
  topBarContent: "both",
  topBarAlign: "spread",
  cardRatio: "4:3",
  heroTintOpacity: null,
  heroTextOpacity: null,
  heroSearchOpacity: null,
  heroPosition: "center",
  heroTextPosition: "auto",
  heroSearchPosition: "auto",
  menuStyle: "flat",
  floatingDock: "hide",
  headingTone: "plain",
  bodyStyleLook: "tiles",
  featuredLayout: "grid",
  reviewsLayout: "grid",
  aboutStyle: "band",
  inventoryView: "grid",
  carPageLayout: "standard",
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
    heroTint: theme.heroTint,
    headingStyle: theme.headingStyle,
    topBar: theme.topBar,
    footerStyle: theme.footerStyle,
    visitContent: theme.visitContent,
    visitMapPlace: theme.visitMapPlace,
    visitMapSize: theme.visitMapSize,
    footerTone: theme.footerTone,
    footerHours: theme.footerHours,
    footerSocials: theme.footerSocials,
    footerAddressBar: theme.footerAddressBar,
    filterStyle: theme.filterStyle,
    filterPlace: theme.filterPlace,
    topBarContent: theme.topBarContent,
    topBarAlign: theme.topBarAlign,
    cardRatio: theme.cardRatio,
    heroTintOpacity: theme.heroTintOpacity ?? null,
    heroTextOpacity: theme.heroTextOpacity ?? null,
    heroSearchOpacity: theme.heroSearchOpacity ?? null,
    heroPosition: theme.heroPosition,
    heroTextPosition: theme.heroTextPosition,
    heroSearchPosition: theme.heroSearchPosition,
    menuStyle: theme.menuStyle,
    floatingDock: theme.floatingDock,
    headingTone: theme.headingTone,
    bodyStyleLook: theme.bodyStyleLook,
    featuredLayout: theme.featuredLayout,
    reviewsLayout: theme.reviewsLayout,
    aboutStyle: theme.aboutStyle,
    inventoryView: theme.inventoryView,
    carPageLayout: theme.carPageLayout,
  };
}

export const LOOKS: Look[] = [
  look("Modern", "Clean and light.", "Clean light", {}),
  // modelled on a traditional dealer site (SPEC 27, docs/design/classic-theme.md)
  look(
    "Classic",
    "Black header with contact details, grey pages, gold-style buttons.",
    "Charcoal",
    {
      font: "titillium",
      headingFont: "match",
      radius: "sm",
      heroLayout: "full",
      heroTextPosition: "center",
      heroSearchPosition: "below",
      cardStyle: "flat",
      headerStyle: "classic",
      menuStyle: "grouped",
      floatingDock: "bottomLeft",
      topBar: "show",
      topBarContent: "none",
      topBarAlign: "center",
      sectionStyle: "plain",
      headingStyle: "centered",
      headingTone: "twoTone",
      bodyStyleLook: "drawings",
      featuredLayout: "carousel",
      reviewsLayout: "carousel",
      aboutStyle: "photoPanel",
      inventoryView: "list",
      filterStyle: "dropdowns",
      filterPlace: "top",
      // Visit us: only the map, edge to edge, under its address strip
      visitContent: "map",
      visitMapPlace: "top",
      visitMapSize: "full",
      carPageLayout: "classic",
      footerStyle: "four",
      footerTone: "secondary",
      footerHours: "show",
      footerSocials: "text",
      footerAddressBar: "show",
    },
  ),
  look("Showroom", "Dark with bold headings.", "Dark showroom", {
    footerStyle: "four",
    footerHours: "show",
    footerSocials: "buttons",
    filterStyle: "card",
    headingFont: "display",
    radius: "sm",
    cardStyle: "shadow",
  }),
  look("Traditional", "Soft colour and serif headings.", "Soft tint", {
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
    filterPlace: "right",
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
    footerStyle: "four",
    footerHours: "show",
    filterStyle: "chips",
    filterPlace: "top",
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
    footerTone: "primary",
    footerSocials: "buttons",
    headingFont: "display",
    radius: "none",
    cardStyle: "shadow",
    sectionStyle: "slanted",
  }),
  look("Minimal", "Black on white, thin lines.", "Clean light", {
    footerStyle: "minimal",
    footerTone: "plain",
    radius: "none",
    heroLayout: "centered",
    headerStyle: "centered",
    cardStyle: "flat",
    buttonStyle: "outline",
    sectionStyle: "plain",
    spacing: "airy",
  }),
  look("Family", "Warm colours and round buttons.", "Cream", {
    filterStyle: "chips",
    font: "rounded",
    radius: "lg",
    heroLayout: "centered",
    cardStyle: "shadow",
    buttonShape: "pill",
  }),
  look("Local", "Simple, with cars in wide rows.", "Soft tint", {
    footerStyle: "four",
    footerHours: "show",
    footerAddressBar: "show",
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
  look("Neon", "Dark slate with a colour wash on top.", "Slate", {
    headingFont: "display",
    heroLayout: "full",
    heroTint: "brand",
    headerStyle: "overlay",
    cardLayout: "overlay",
    buttonShape: "pill",
    buttonStyle: "outline",
    headingStyle: "plain",
    sectionStyle: "slanted",
    topBar: "hide",
  }),
  look("Heritage", "Traditional, centred and serif.", "Cream", {
    font: "serif",
    radius: "sm",
    heroLayout: "centered",
    headerStyle: "centered",
    headingStyle: "centered",
    footerStyle: "centered",
  }),
  look("Metro", "Your colour fills the whole page.", "Colour block", {
    radius: "none",
    heroLayout: "compact",
    cardStyle: "flat",
    cardLayout: "compact",
    columns: "4",
    headingStyle: "plain",
    sectionStyle: "plain",
  }),
  look("Boutique", "Small, calm and centred.", "Soft tint", {
    headingFont: "serif",
    radius: "lg",
    heroLayout: "centered",
    cardLayout: "overlay",
    columns: "2",
    buttonShape: "pill",
    headingStyle: "centered",
    footerStyle: "centered",
    sectionStyle: "plain",
    spacing: "airy",
    topBar: "hide",
  }),
  look("Garage", "Dark and tough, cars in rows.", "Dark showroom", {
    headingFont: "display",
    radius: "none",
    heroLayout: "search",
    cardLayout: "list",
    sectionStyle: "slanted",
    spacing: "compact",
  }),
  look("Coastal", "Soft, round and bright.", "Soft tint", {
    font: "rounded",
    radius: "lg",
    heroLayout: "full",
    heroTint: "brand",
    cardStyle: "shadow",
    buttonShape: "pill",
    headingStyle: "centered",
    footerStyle: "centered",
  }),
  look("Executive", "Dark slate, sharp and businesslike.", "Slate", {
    filterStyle: "boxes",
    radius: "sm",
    heroLayout: "halves",
    cardStyle: "flat",
    buttonStyle: "outline",
    headingStyle: "plain",
    sectionStyle: "plain",
  }),
  look("Express", "Fast to scan: search, then rows.", "Clean light", {
    heroLayout: "search",
    heroTint: "brand",
    cardStyle: "shadow",
    cardLayout: "list",
    buttonShape: "pill",
    headingStyle: "plain",
    spacing: "compact",
    topBar: "hide",
  }),
  look("Gallery", "A clean wall of car photos.", "Black and brand", {
    radius: "none",
    heroLayout: "compact",
    headerStyle: "centered",
    cardStyle: "flat",
    cardLayout: "overlay",
    headingStyle: "centered",
    footerStyle: "centered",
    sectionStyle: "plain",
    spacing: "airy",
  }),
  look("Spotlight", "Bold colour with a big tinted top.", "Colour block", {
    headingFont: "display",
    radius: "lg",
    heroLayout: "full",
    heroTint: "brand",
    headerStyle: "overlay",
    cardStyle: "shadow",
    buttonShape: "pill",
    headingStyle: "centered",
  }),
  look("Sunset", "Warm pages and a light colour wash.", "Cream", {
    headingFont: "serif",
    heroLayout: "full",
    heroTint: "brand",
    heroTintOpacity: 55,
    headerStyle: "centered",
    buttonShape: "pill",
    cardRatio: "16:9",
    headingStyle: "centered",
  }),
  look("Night drive", "Deep dark with square photos.", "Midnight", {
    headingFont: "display",
    radius: "sm",
    heroLayout: "halves",
    cardStyle: "flat",
    cardLayout: "overlay",
    cardRatio: "1:1",
    buttonShape: "pill",
    buttonStyle: "outline",
    headingStyle: "plain",
    topBar: "hide",
  }),
  look("Studio", "A tidy grid of square photos.", "Clean light", {
    radius: "none",
    heroLayout: "compact",
    cardStyle: "flat",
    cardLayout: "compact",
    cardRatio: "1:1",
    columns: "4",
    headingStyle: "centered",
    sectionStyle: "plain",
  }),
  look(
    "Prestige",
    "Black and white with a clear photo on top.",
    "Black and brand",
    {
      headingFont: "serif",
      radius: "none",
      heroLayout: "full",
      heroTintOpacity: 40,
      headerStyle: "overlay",
      cardRatio: "16:9",
      columns: "2",
      buttonStyle: "outline",
      headingStyle: "centered",
      footerStyle: "centered",
      sectionStyle: "plain",
      spacing: "airy",
    },
  ),
  look("Urban", "Slate, busy and compact.", "Slate", {
    radius: "sm",
    heroLayout: "search",
    cardLayout: "compact",
    cardRatio: "16:9",
    columns: "4",
    buttonShape: "pill",
    headingStyle: "plain",
    sectionStyle: "slanted",
    spacing: "compact",
  }),
  look("Classic lot", "Serif text and cars in rows.", "Soft tint", {
    font: "serif",
    radius: "sm",
    cardLayout: "list",
    buttonStyle: "outline",
  }),
  look("Vivid", "Full colour, round and playful.", "Colour block", {
    font: "rounded",
    radius: "lg",
    heroLayout: "centered",
    cardStyle: "shadow",
    cardRatio: "1:1",
    buttonShape: "pill",
    headingStyle: "centered",
    footerStyle: "centered",
  }),
  look("Outline", "Thin lines everywhere, nothing filled.", "Clean light", {
    radius: "none",
    heroLayout: "halves",
    headerStyle: "centered",
    cardRatio: "16:9",
    buttonStyle: "outline",
    headingStyle: "plain",
    sectionStyle: "plain",
  }),
  look("Drive-in", "Dark, round and friendly.", "Dark showroom", {
    font: "rounded",
    headingFont: "match",
    radius: "lg",
    heroLayout: "full",
    heroTint: "brand",
    heroTintOpacity: 70,
    cardStyle: "shadow",
    cardRatio: "16:9",
    buttonShape: "pill",
    headingStyle: "centered",
    footerStyle: "centered",
  }),
  look("Catalogue", "Warm pages, search first, cars in rows.", "Cream", {
    radius: "sm",
    heroLayout: "search",
    cardStyle: "shadow",
    cardLayout: "list",
    spacing: "compact",
  }),
];

// the themes in groups, so a long list is easier to read
const GROUPS: Array<{ title: string; note: string; palettes: string[] }> = [
  {
    title: "Light and clean",
    note: "White pages.",
    palettes: ["Clean light"],
  },
  {
    title: "Soft and warm",
    note: "Tinted or cream pages.",
    palettes: ["Soft tint", "Cream"],
  },
  {
    title: "Dark",
    note: "Dark pages.",
    palettes: ["Dark showroom", "Midnight", "Slate", "Charcoal"],
  },
  {
    title: "Bold colour",
    note: "Black buttons or a page in your colour.",
    palettes: ["Black and brand", "Colour block"],
  },
];

export const LOOK_GROUPS = GROUPS.map(({ title, note, palettes }) => ({
  title,
  note,
  looks: LOOKS.filter((item) => palettes.includes(item.palette)),
}));
