import { z } from "zod";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const httpsUrl = z.string().startsWith("https://");
const time = z
  .string()
  .regex(/^\d{2}:\d{2}$/)
  .nullable();

export const themeSchema = z.object({
  brand: hexColor.default("#1f2937"),
  brandForeground: hexColor.optional(),
  radius: z.enum(["none", "sm", "md", "lg"]).default("md"),
  font: z.enum(["sans", "serif", "rounded"]).default("sans"),
  style: z.enum(["light", "dark"]).default("light"),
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
  z.object({ key: z.enum(HOME_SECTION_KEYS), enabled: z.boolean() }),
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

function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

// WCAG contrast ratio between two hex colours, from 1 to 21
export function contrastRatio(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
}

// picks black or white text, whichever has the higher contrast on the brand colour
export function contrastForeground(hex: string): string {
  return contrastRatio(hex, "#000000") >= contrastRatio(hex, "#ffffff")
    ? "#000000"
    : "#ffffff";
}
