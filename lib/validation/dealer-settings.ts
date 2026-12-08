import { z } from "zod";
import { aboutSettingsSchema } from "./about";
import { MAX_SLIDES } from "@/lib/storage/slides";
import { contrast, readableOn } from "@/lib/theme/palette";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const httpsUrl = z.string().startsWith("https://");
const time = z
  .string()
  .regex(/^\d{2}:\d{2}$/)
  .nullable();

export const HEADING_FONTS = [
  "match",
  "sans",
  "serif",
  "rounded",
  "display",
] as const;
export const HERO_LAYOUTS = [
  "split",
  "centered",
  "compact",
  "full",
  "halves",
  "search",
] as const;
// layout choices; the first value of each is the default
export const LAYOUT_OPTIONS = {
  headerStyle: ["standard", "centered", "overlay", "classic"],
  cardLayout: ["standard", "overlay", "compact", "list"],
  columns: ["3", "2", "4"],
  buttonShape: ["match", "pill"],
  buttonStyle: ["filled", "outline"],
  sectionStyle: ["bands", "plain", "slanted"],
  spacing: ["normal", "compact", "airy"],
  heroTint: ["dark", "brand"],
  headingStyle: ["bar", "plain", "centered"],
  topBar: ["show", "hide"],
  footerStyle: ["columns", "centered", "four", "minimal"],
  // the "Visit us" section of the home page: what it shows, where the map sits, how wide it is
  visitContent: ["all", "map", "mapAddress", "details"],
  visitMapPlace: ["right", "left", "top", "bottom"],
  visitMapSize: ["normal", "wide", "full"],
  // the footer's colour: the secondary colour, the primary colour, or the page's own
  footerTone: ["secondary", "primary", "plain"],
  footerHours: ["hide", "show"],
  footerSocials: ["text", "buttons", "hide"],
  // a strip with the address, right above the footer
  footerAddressBar: ["hide", "show"],
  // the car filters on the inventory pages: how they look and where they sit
  filterStyle: ["list", "card", "boxes", "chips", "dropdowns"],
  filterPlace: ["left", "right", "top"],
  // the thin bar above the menu: what it shows and where the text sits
  topBarContent: ["both", "address", "phone", "none"],
  topBarAlign: ["spread", "left", "center", "right"],
  cardRatio: ["4:3", "16:9", "1:1"],
  // where the headline and the search box sit: a spot over the hero photo, or
  // under it; "auto" follows the top section layout (and the search follows the text)
  heroTextPosition: [
    "auto",
    "top-left",
    "top",
    "top-right",
    "left",
    "center",
    "right",
    "bottom-left",
    "bottom",
    "bottom-right",
    "below",
  ],
  heroSearchPosition: [
    "auto",
    "top-left",
    "top",
    "top-right",
    "left",
    "center",
    "right",
    "bottom-left",
    "bottom",
    "bottom-right",
    "below",
  ],
  // which part of the hero photo or video stays in view when it is cropped
  heroPosition: [
    "center",
    "top",
    "bottom",
    "left",
    "right",
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
  ],
  // home page section colours: the theme's own, one colour, or two that take turns
  sectionBackground: ["theme", "single", "alternate"],
  // movement on the public site; a visitor who asked for reduced motion gets none
  motion: ["off", "subtle", "lively"],
  // the Classic theme's parts (SPEC 27.1); each is off for every other look
  menuStyle: ["flat", "grouped"],
  // "show" is the middle of the left edge
  floatingDock: ["hide", "show", "bottomLeft", "bottomRight"],
  headingTone: ["plain", "twoTone"],
  bodyStyleLook: ["tiles", "drawings"],
  featuredLayout: ["grid", "carousel"],
  reviewsLayout: ["grid", "carousel"],
  aboutStyle: ["band", "photoPanel"],
  inventoryView: ["grid", "list"],
  carPageLayout: ["standard", "classic"],
} as const;
export const LAYOUT_KEYS = Object.keys(LAYOUT_OPTIONS) as Array<
  keyof typeof LAYOUT_OPTIONS
>;
export const CARD_STYLES = ["outline", "shadow", "flat"] as const;

// the row of short highlights on the home page
export const HIGHLIGHT_ICONS = [
  "tag",
  "card",
  "repeat",
  "key",
  "shield",
  "star",
  "clock",
  "wrench",
  "truck",
  "thumb",
  "badge",
  "pin",
  "phone",
  "car",
] as const;
export const HIGHLIGHT_LINKS = [
  "none",
  "inventory",
  "financing",
  "tradeIn",
  "testDrive",
  "contact",
  "about",
  "reviews",
] as const;
export const MAX_HIGHLIGHTS = 4;
export const MAX_FOOTER_BADGES = 6;
export const highlightsSchema = z
  .array(
    z.object({
      icon: z.enum(HIGHLIGHT_ICONS),
      title: z
        .string()
        .trim()
        .min(1, "Each highlight needs a title.")
        .max(40, "A highlight title is too long."),
      text: z
        .string()
        .trim()
        .max(80, "A highlight text is too long.")
        .optional(),
      link: z.enum(HIGHLIGHT_LINKS),
    }),
  )
  .min(1, "Keep at least one highlight.")
  .max(MAX_HIGHLIGHTS, "Use up to four highlights.");
export type Highlight = z.infer<typeof highlightsSchema>[number];

export const themeSchema = z.object({
  brand: hexColor.default("#1f2937"),
  brandForeground: hexColor.optional(),
  radius: z.enum(["none", "sm", "md", "lg"]).default("md"),
  font: z
    .enum(["sans", "serif", "rounded", "titillium"])
    .default("sans")
    .catch("sans"),
  style: z.enum(["light", "dark"]).default("light"),
  // the rest of the palette; unset colours follow the style
  secondary: hexColor.optional(),
  accent: hexColor.optional(),
  background: hexColor.optional(),
  neutral: hexColor.optional(),
  // unset: bold capitals in the dark style, the body font otherwise
  headingFont: z.enum(HEADING_FONTS).optional(),
  // a value this version does not know falls back to the default
  heroLayout: z.enum(HERO_LAYOUTS).default("split").catch("split"),
  cardStyle: z.enum(CARD_STYLES).default("outline").catch("outline"),
  headerStyle: z
    .enum(LAYOUT_OPTIONS.headerStyle)
    .default("standard")
    .catch("standard"),
  cardLayout: z
    .enum(LAYOUT_OPTIONS.cardLayout)
    .default("standard")
    .catch("standard"),
  columns: z.enum(LAYOUT_OPTIONS.columns).default("3").catch("3"),
  buttonShape: z
    .enum(LAYOUT_OPTIONS.buttonShape)
    .default("match")
    .catch("match"),
  buttonStyle: z
    .enum(LAYOUT_OPTIONS.buttonStyle)
    .default("filled")
    .catch("filled"),
  sectionStyle: z
    .enum(LAYOUT_OPTIONS.sectionStyle)
    .default("bands")
    .catch("bands"),
  spacing: z.enum(LAYOUT_OPTIONS.spacing).default("normal").catch("normal"),
  heroTint: z.enum(LAYOUT_OPTIONS.heroTint).default("dark").catch("dark"),
  headingStyle: z.enum(LAYOUT_OPTIONS.headingStyle).default("bar").catch("bar"),
  topBar: z.enum(LAYOUT_OPTIONS.topBar).default("show").catch("show"),
  visitContent: z.enum(LAYOUT_OPTIONS.visitContent).default("all").catch("all"),
  visitMapPlace: z
    .enum(LAYOUT_OPTIONS.visitMapPlace)
    .default("right")
    .catch("right"),
  visitMapSize: z
    .enum(LAYOUT_OPTIONS.visitMapSize)
    .default("normal")
    .catch("normal"),
  footerTone: z
    .enum(LAYOUT_OPTIONS.footerTone)
    .default("secondary")
    .catch("secondary"),
  footerHours: z.enum(LAYOUT_OPTIONS.footerHours).default("hide").catch("hide"),
  footerSocials: z
    .enum(LAYOUT_OPTIONS.footerSocials)
    .default("text")
    .catch("text"),
  footerAddressBar: z
    .enum(LAYOUT_OPTIONS.footerAddressBar)
    .default("hide")
    .catch("hide"),
  filterStyle: z.enum(LAYOUT_OPTIONS.filterStyle).default("list").catch("list"),
  filterPlace: z.enum(LAYOUT_OPTIONS.filterPlace).default("left").catch("left"),
  topBarContent: z
    .enum(LAYOUT_OPTIONS.topBarContent)
    .default("both")
    .catch("both"),
  topBarAlign: z
    .enum(LAYOUT_OPTIONS.topBarAlign)
    .default("spread")
    .catch("spread"),
  // the dealer's own short message in the top bar
  topBarText: z.string().trim().max(80).optional().catch(undefined),
  footerStyle: z
    .enum(LAYOUT_OPTIONS.footerStyle)
    .default("columns")
    .catch("columns"),
  cardRatio: z.enum(LAYOUT_OPTIONS.cardRatio).default("4:3").catch("4:3"),
  heroTextPosition: z
    .enum(LAYOUT_OPTIONS.heroTextPosition)
    .default("auto")
    .catch("auto"),
  heroSearchPosition: z
    .enum(LAYOUT_OPTIONS.heroSearchPosition)
    .default("auto")
    .catch("auto"),
  sectionBackground: z
    .enum(LAYOUT_OPTIONS.sectionBackground)
    .default("theme")
    .catch("theme"),
  // the first and second section colour; "single" uses the first only
  sectionColourA: hexColor.optional().catch(undefined),
  sectionColourB: hexColor.optional().catch(undefined),
  motion: z.enum(LAYOUT_OPTIONS.motion).default("off").catch("off"),
  menuStyle: z.enum(LAYOUT_OPTIONS.menuStyle).default("flat").catch("flat"),
  floatingDock: z
    .enum(LAYOUT_OPTIONS.floatingDock)
    .default("hide")
    .catch("hide"),
  headingTone: z
    .enum(LAYOUT_OPTIONS.headingTone)
    .default("plain")
    .catch("plain"),
  bodyStyleLook: z
    .enum(LAYOUT_OPTIONS.bodyStyleLook)
    .default("tiles")
    .catch("tiles"),
  featuredLayout: z
    .enum(LAYOUT_OPTIONS.featuredLayout)
    .default("grid")
    .catch("grid"),
  reviewsLayout: z
    .enum(LAYOUT_OPTIONS.reviewsLayout)
    .default("grid")
    .catch("grid"),
  aboutStyle: z.enum(LAYOUT_OPTIONS.aboutStyle).default("band").catch("band"),
  inventoryView: z
    .enum(LAYOUT_OPTIONS.inventoryView)
    .default("grid")
    .catch("grid"),
  carPageLayout: z
    .enum(LAYOUT_OPTIONS.carPageLayout)
    .default("standard")
    .catch("standard"),
  heroPosition: z
    .enum(LAYOUT_OPTIONS.heroPosition)
    .default("center")
    .catch("center"),
  // how solid the search box over the hero is, 0 to 100; unset: fully solid
  heroSearchOpacity: z
    .number()
    .int()
    .min(0)
    .max(100)
    .optional()
    .catch(undefined),
  // how solid the shade over the hero photo is, 0 to 100; unset: the built-in shade
  heroTintOpacity: z.number().int().min(0).max(100).optional().catch(undefined),
  // how solid the headline text over the hero is, 20 to 100; unset: fully solid
  heroTextOpacity: z
    .number()
    .int()
    .min(20)
    .max(100)
    .optional()
    .catch(undefined),
  // the home page slideshow: saved entries in order (saved from the Home page tab)
  heroSlides: z
    .array(z.string().max(200))
    .max(MAX_SLIDES)
    .optional()
    .catch(undefined),
  // seconds each photo stays; unset: the default
  heroSlideSeconds: z.number().int().min(3).max(20).optional().catch(undefined),
  // the dealer's membership badges for the footer (saved from their own uploads)
  footerBadges: z
    .array(
      z.object({
        path: z.string().max(200),
        name: z.string().trim().min(1).max(40),
      }),
    )
    .max(MAX_FOOTER_BADGES)
    .optional()
    .catch(undefined),
  // the storage path of the dealer's vehicle history badge (saved from its own upload)
  historyBadge: z.string().max(200).optional().catch(undefined),
  // the photo behind the about section (aboutStyle "photoPanel")
  aboutPhoto: z.string().max(200).optional().catch(undefined),
  // the dealer's own highlights; unset: the automatic list (saved from the Home page tab)
  highlights: highlightsSchema.optional().catch(undefined),
});

export const hoursSchema = z.array(
  z.object({
    day: z.number().int().min(0).max(6),
    open: time,
    close: time,
  }),
);

export const socialsSchema = z
  .object({
    instagram: httpsUrl,
    facebook: httpsUrl,
    tiktok: httpsUrl,
    youtube: httpsUrl,
    x: httpsUrl,
    googleBusiness: httpsUrl,
  })
  .partial();

export const featuresSchema = z.object({
  testDrive: z.boolean().default(true),
  tradeIn: z.boolean().default(true),
  calculator: z.boolean().default(true),
  financing: z.boolean().default(true),
  reviews: z.boolean().default(true),
  team: z.boolean().default(true),
  comingSoon: z.boolean().default(true),
  sold: z.boolean().default(true),
  about: z.boolean().default(true),
});

export const HOME_SECTION_KEYS = [
  "hero",
  "highlights",
  "featured",
  "bodyStyles",
  "about",
  "reviews",
  "location",
  "contact",
] as const;

export const homeSectionsSchema = z.array(
  z.object({
    key: z.enum(HOME_SECTION_KEYS),
    enabled: z.boolean(),
    // this section's own background, over the pattern
    background: hexColor.optional().catch(undefined),
    // the About section's title, button and picture (SPEC 28)
    about: aboutSettingsSchema.optional().catch(undefined),
  }),
);

export type Theme = z.infer<typeof themeSchema>;
export type Hours = z.infer<typeof hoursSchema>;
export type Socials = z.infer<typeof socialsSchema>;
export type Features = z.infer<typeof featuresSchema>;
export type HomeSections = z.infer<typeof homeSectionsSchema>;

// keeps the dealer's order and adds any section they have not saved yet, switched on.
// A section added to the platform later shows up in its default place.
function withEverySection(saved: HomeSections): HomeSections {
  const result = saved.filter(
    (section, index) =>
      saved.findIndex((other) => other.key === section.key) === index,
  );
  HOME_SECTION_KEYS.forEach((key, index) => {
    if (!result.some((section) => section.key === key)) {
      result.splice(Math.min(index, result.length), 0, { key, enabled: true });
    }
  });
  return result;
}

// parses stored JSON and falls back to defaults when it is invalid
export function parseDealerSettings(row: {
  theme: unknown;
  hours: unknown;
  socials: unknown;
  features: unknown;
  home_sections: unknown;
}) {
  const sections = homeSectionsSchema.safeParse(row.home_sections);
  return {
    theme: themeSchema.safeParse(row.theme).data ?? themeSchema.parse({}),
    hours: hoursSchema.safeParse(row.hours).data ?? [],
    socials: socialsSchema.safeParse(row.socials).data ?? {},
    features:
      featuresSchema.safeParse(row.features).data ?? featuresSchema.parse({}),
    homeSections: withEverySection(sections.success ? sections.data : []),
  };
}

// WCAG contrast ratio between two hex colours, from 1 to 21
export const contrastRatio = contrast;

// picks black or white text, whichever has the higher contrast on the brand colour
export const contrastForeground = readableOn;
