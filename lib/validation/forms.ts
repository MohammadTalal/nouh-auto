// One parser per admin form, used in the browser and again on the server (rule 8).
import { z } from "zod";
import { aboutFormSchema, type AboutForm } from "./about";
import { isGoogleMapsUrl } from "./urls";
import {
  contractTextSchema,
  type ContractText,
} from "@/lib/sales/contract-text";
import { libraryVideoId } from "@/lib/storage/library";
import {
  DEFAULT_SLIDE_SECONDS,
  MAX_SLIDES,
  resolveSlide,
  SLIDE_SECONDS,
} from "@/lib/storage/slides";
import { videoRefPath } from "@/lib/storage/video-rules";
import { isDarkColour } from "@/lib/theme/palette";
import {
  CARD_STYLES,
  HEADING_FONTS,
  HERO_LAYOUTS,
  highlightsSchema,
  type Highlight,
  LAYOUT_KEYS,
  LAYOUT_OPTIONS,
  HOME_SECTION_KEYS,
  homeSectionsSchema,
  type Features,
  type HomeSections,
  type Hours,
  type Socials,
  type Theme,
} from "./dealer-settings";

export type Parsed<T> = { ok: true; data: T } | { ok: false; error: string };

const hex = /^#[0-9a-fA-F]{6}$/;
const SOCIAL_KEYS = [
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "x",
  "googleBusiness",
] as const;
const FEATURE_KEYS = [
  "testDrive",
  "tradeIn",
  "calculator",
  "financing",
  "reviews",
  "team",
  "comingSoon",
  "sold",
  "about",
] as const;

const read = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};
const blank = (value: string) => (value === "" ? undefined : value);

const text = (max: number) => z.string().max(max, "That text is too long.");
const optional = (max: number) => text(max).optional();
const httpsUrl = (label: string) =>
  z
    .string()
    .max(500)
    .refine((value) => value.startsWith("https://") && URL.canParse(value), {
      message: `${label} must be a link that starts with https://`,
    })
    .optional();

const failure = (error: z.ZodError): { ok: false; error: string } => ({
  ok: false,
  error: error.issues[0].message,
});

function finish<T>(result: z.ZodSafeParseResult<T>): Parsed<T> {
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: result.error.issues[0].message };
}

const profileSchema = z.object({
  name: text(100).min(1, "Enter the dealership name."),
  legalName: optional(120),
  phone: optional(30),
  email: z.email("Enter a valid email.").optional(),
  addressLine: optional(120),
  city: optional(60),
  province: optional(30),
  postalCode: optional(12),
  registrationNote: optional(300),
  // printed in the header of the sales contract (SPEC 24.10)
  fax: optional(30),
  taxId: optional(40),
  dealerRegistrationNumber: optional(40),
  mapEmbedUrl: z
    .string()
    .max(1000)
    .refine(isGoogleMapsUrl, "The map link must be a Google Maps embed link.")
    .optional(),
});
export type ProfileValues = z.infer<typeof profileSchema> & {
  socials: Socials;
};

function parseProfile(form: FormData): Parsed<ProfileValues> {
  const base = profileSchema.safeParse(
    Object.fromEntries(
      Object.keys(profileSchema.shape).map((key) => [
        key,
        blank(read(form, key)),
      ]),
    ),
  );
  if (!base.success) return failure(base.error);

  const socials: Socials = {};
  for (const key of SOCIAL_KEYS) {
    const link = httpsUrl("Each social link").safeParse(
      blank(read(form, `social_${key}`)),
    );
    if (!link.success) return failure(link.error);
    if (link.data) socials[key] = link.data;
  }
  return { ok: true, data: { ...base.data, socials } };
}

function parseHours(form: FormData): Parsed<Hours> {
  const hours: Hours = [];
  for (let day = 0; day <= 6; day++) {
    const open = read(form, `open_${day}`);
    const close = read(form, `close_${day}`);
    if (form.get(`closed_${day}`) === "on" || (!open && !close)) {
      hours.push({ day, open: null, close: null });
      continue;
    }
    const valid = /^\d{2}:\d{2}$/;
    if (!valid.test(open) || !valid.test(close) || open >= close) {
      return {
        ok: false,
        error: "Each open day needs an opening time before its closing time.",
      };
    }
    hours.push({ day, open, close });
  }
  return { ok: true, data: hours };
}

const brandingSchema = z.object({
  brand: z.string().regex(hex, "Pick a brand colour."),
  brandForeground: z
    .string()
    .regex(hex, "Pick a valid text colour.")
    .optional(),
  radius: z.enum(["none", "sm", "md", "lg"]),
  font: z.enum(["sans", "serif", "rounded", "titillium"]),
  style: z.enum(["light", "dark"]),
  secondary: z.string().regex(hex, "Pick a valid secondary colour.").optional(),
  accent: z.string().regex(hex, "Pick a valid accent colour.").optional(),
  background: z
    .string()
    .regex(hex, "Pick a valid background colour.")
    .optional(),
  neutral: z.string().regex(hex, "Pick a valid text colour.").optional(),
  headingFont: z.enum(HEADING_FONTS).optional(),
  heroLayout: z.enum(HERO_LAYOUTS),
  cardStyle: z.enum(CARD_STYLES),
  headerStyle: z.enum(LAYOUT_OPTIONS.headerStyle),
  cardLayout: z.enum(LAYOUT_OPTIONS.cardLayout),
  columns: z.enum(LAYOUT_OPTIONS.columns),
  buttonShape: z.enum(LAYOUT_OPTIONS.buttonShape),
  buttonStyle: z.enum(LAYOUT_OPTIONS.buttonStyle),
  sectionStyle: z.enum(LAYOUT_OPTIONS.sectionStyle),
  sectionBackground: z.enum(LAYOUT_OPTIONS.sectionBackground),
  sectionColourA: z
    .string()
    .regex(hex, "Pick a valid first section colour.")
    .optional(),
  sectionColourB: z
    .string()
    .regex(hex, "Pick a valid second section colour.")
    .optional(),
  motion: z.enum(LAYOUT_OPTIONS.motion),
  menuStyle: z.enum(LAYOUT_OPTIONS.menuStyle),
  floatingDock: z.enum(LAYOUT_OPTIONS.floatingDock),
  headingTone: z.enum(LAYOUT_OPTIONS.headingTone),
  bodyStyleLook: z.enum(LAYOUT_OPTIONS.bodyStyleLook),
  featuredLayout: z.enum(LAYOUT_OPTIONS.featuredLayout),
  reviewsLayout: z.enum(LAYOUT_OPTIONS.reviewsLayout),
  aboutStyle: z.enum(LAYOUT_OPTIONS.aboutStyle),
  inventoryView: z.enum(LAYOUT_OPTIONS.inventoryView),
  carPageLayout: z.enum(LAYOUT_OPTIONS.carPageLayout),
  spacing: z.enum(LAYOUT_OPTIONS.spacing),
  heroTint: z.enum(LAYOUT_OPTIONS.heroTint),
  headingStyle: z.enum(LAYOUT_OPTIONS.headingStyle),
  topBar: z.enum(LAYOUT_OPTIONS.topBar),
  footerStyle: z.enum(LAYOUT_OPTIONS.footerStyle),
  visitContent: z.enum(LAYOUT_OPTIONS.visitContent),
  visitMapPlace: z.enum(LAYOUT_OPTIONS.visitMapPlace),
  visitMapSize: z.enum(LAYOUT_OPTIONS.visitMapSize),
  footerTone: z.enum(LAYOUT_OPTIONS.footerTone),
  footerHours: z.enum(LAYOUT_OPTIONS.footerHours),
  footerSocials: z.enum(LAYOUT_OPTIONS.footerSocials),
  footerAddressBar: z.enum(LAYOUT_OPTIONS.footerAddressBar),
  filterStyle: z.enum(LAYOUT_OPTIONS.filterStyle),
  filterPlace: z.enum(LAYOUT_OPTIONS.filterPlace),
  topBarContent: z.enum(LAYOUT_OPTIONS.topBarContent),
  topBarAlign: z.enum(LAYOUT_OPTIONS.topBarAlign),
  topBarText: z
    .string()
    .max(80, "The top bar message is too long (80 letters at most).")
    .optional(),
  cardRatio: z.enum(LAYOUT_OPTIONS.cardRatio),
  heroPosition: z.enum(LAYOUT_OPTIONS.heroPosition),
  heroTextPosition: z.enum(LAYOUT_OPTIONS.heroTextPosition),
  heroSearchPosition: z.enum(LAYOUT_OPTIONS.heroSearchPosition),
  heroSearchOpacity: z
    .number("Enter a search box strength from 0 to 100.")
    .int("Enter a search box strength from 0 to 100.")
    .min(0, "Enter a search box strength from 0 to 100.")
    .max(100, "Enter a search box strength from 0 to 100.")
    .optional(),
  heroTextOpacity: z
    .number("Enter a text strength from 20 to 100.")
    .int("Enter a text strength from 20 to 100.")
    .min(20, "Enter a text strength from 20 to 100.")
    .max(100, "Enter a text strength from 20 to 100.")
    .optional(),
  heroTintOpacity: z
    .number("Enter a strength from 0 to 100.")
    .int("Enter a strength from 0 to 100.")
    .min(0, "Enter a strength from 0 to 100.")
    .max(100, "Enter a strength from 0 to 100.")
    .optional(),
});

function parseBranding(form: FormData): Parsed<Theme> {
  const background = blank(read(form, "background"));
  // a chosen background decides light or dark; without one the old switch does
  const style =
    background && hex.test(background)
      ? isDarkColour(background)
        ? "dark"
        : "light"
      : read(form, "style") || "light";
  return finish(
    brandingSchema.safeParse({
      brand: read(form, "brand"),
      brandForeground:
        form.get("autoForeground") === "on"
          ? undefined
          : blank(read(form, "brandForeground")),
      radius: read(form, "radius"),
      font: read(form, "font"),
      style,
      secondary: blank(read(form, "secondary")),
      accent: blank(read(form, "accent")),
      background,
      neutral: blank(read(form, "neutral")),
      headingFont: blank(read(form, "headingFont")),
      heroLayout: read(form, "heroLayout") || "split",
      cardStyle: read(form, "cardStyle") || "outline",
      topBarText: blank(read(form, "topBarText")),
      sectionColourA: blank(read(form, "sectionColourA")),
      sectionColourB: blank(read(form, "sectionColourB")),
      heroSearchOpacity:
        read(form, "heroSearchOpacity") === ""
          ? undefined
          : Number(read(form, "heroSearchOpacity")),
      heroTextOpacity:
        read(form, "heroTextOpacity") === ""
          ? undefined
          : Number(read(form, "heroTextOpacity")),
      heroTintOpacity:
        read(form, "heroTintOpacity") === ""
          ? undefined
          : Number(read(form, "heroTintOpacity")),
      // a field the form did not send keeps its default
      ...Object.fromEntries(
        LAYOUT_KEYS.map((key) => [
          key,
          read(form, key) || LAYOUT_OPTIONS[key][0],
        ]),
      ),
    }),
  );
}

const homeSchema = z.object({
  heroHeadline: optional(120),
  heroSubheadline: optional(200),
  // the dealer's own https link, or a video from the platform's library
  heroVideoUrl: z
    .string()
    .max(500)
    .refine(
      (value) =>
        Boolean(libraryVideoId(value)) ||
        Boolean(videoRefPath(value)) ||
        (value.startsWith("https://") && URL.canParse(value)),
      "The video link must be a link that starts with https://",
    )
    .optional(),
  aboutBlurb: optional(2000),
});
export type HomeValues = z.infer<typeof homeSchema> & {
  homeSections: HomeSections;
  // undefined: use the automatic highlights
  highlights?: Highlight[];
  // undefined: no slideshow
  heroSlides?: string[];
  heroSlideSeconds: number;
};

function parseHome(form: FormData): Parsed<HomeValues> {
  const base = homeSchema.safeParse({
    heroHeadline: blank(read(form, "heroHeadline")),
    heroSubheadline: blank(read(form, "heroSubheadline")),
    heroVideoUrl: blank(read(form, "heroVideoUrl")),
    aboutBlurb: blank(read(form, "aboutBlurb")),
  });
  if (!base.success) return failure(base.error);

  let raw: unknown;
  try {
    raw = JSON.parse(read(form, "homeSections"));
  } catch {
    return { ok: false, error: "The section list is not valid." };
  }
  const sections = homeSectionsSchema.safeParse(raw);
  const complete =
    sections.success &&
    sections.data.length === HOME_SECTION_KEYS.length &&
    HOME_SECTION_KEYS.every((key) =>
      sections.data.some((section) => section.key === key),
    );
  if (!sections.success || !complete) {
    return { ok: false, error: "The section list is not valid." };
  }
  let highlights: Highlight[] | undefined;
  const ownHighlights = read(form, "highlights");
  if (ownHighlights) {
    let list: unknown;
    try {
      list = JSON.parse(ownHighlights);
    } catch {
      return { ok: false, error: "The highlights are not valid." };
    }
    const parsed = highlightsSchema.safeParse(list);
    if (!parsed.success) return failure(parsed.error);
    highlights = parsed.data;
  }
  let heroSlides: string[] | undefined;
  const ownSlides = read(form, "heroSlides");
  if (ownSlides) {
    let list: unknown;
    try {
      list = JSON.parse(ownSlides);
    } catch {
      return { ok: false, error: "The slideshow is not valid." };
    }
    const parsed = z.array(z.string()).max(MAX_SLIDES).safeParse(list);
    if (!parsed.success || parsed.data.some((ref) => !resolveSlide(ref))) {
      return { ok: false, error: "The slideshow is not valid." };
    }
    if (parsed.data.length > 0) heroSlides = parsed.data;
  }
  // the About section's settings (SPEC 28); the picture path is kept by the server
  // when the form has none, the stored ones are kept
  let about: AboutForm | undefined;
  const ownAbout = read(form, "about");
  if (ownAbout) {
    try {
      const parsed = aboutFormSchema.safeParse(JSON.parse(ownAbout));
      if (!parsed.success) return failure(parsed.error);
      about = parsed.data;
    } catch {
      return { ok: false, error: "The About settings are not valid." };
    }
  }
  const seconds = Number(read(form, "heroSlideSeconds"));
  const heroSlideSeconds = SLIDE_SECONDS.some((value) => value === seconds)
    ? seconds
    : DEFAULT_SLIDE_SECONDS;
  return {
    ok: true,
    data: {
      ...base.data,
      homeSections: sections.data.map((section) =>
        section.key === "about" && about
          ? { ...section, about: { ...about, photo: undefined } }
          : { ...section, about: undefined },
      ),
      highlights,
      heroSlides,
      heroSlideSeconds,
    },
  };
}

const percent = (max: number, label: string) =>
  z.preprocess(
    (value) => Number(value),
    z
      .number({ error: `Enter ${label}.` })
      .min(0, `Enter ${label}.`)
      .max(max, `${label} is too high.`)
      .transform((value) => Math.round(value * 100)),
  );

const featuresSchema = z.object({
  financingUrl: httpsUrl("The financing link"),
  taxRateBps: percent(30, "the tax rate"),
  defaultInterestRateBps: percent(50, "the interest rate"),
  defaultTermMonths: z.preprocess(
    (value) => Number(value),
    z
      .number({ error: "Enter the term in months." })
      .int("Enter the term in months.")
      .min(6, "The term must be 6 to 120 months.")
      .max(120, "The term must be 6 to 120 months."),
  ),
  priceDisclaimer: text(200).min(1, "Enter the price disclaimer."),
});
export type FeaturesValues = z.infer<typeof featuresSchema> & {
  features: Features;
};

function parseFeatures(form: FormData): Parsed<FeaturesValues> {
  const base = featuresSchema.safeParse({
    financingUrl: blank(read(form, "financingUrl")),
    taxRateBps: read(form, "taxRate"),
    defaultInterestRateBps: read(form, "interestRate"),
    defaultTermMonths: read(form, "termMonths"),
    priceDisclaimer: read(form, "priceDisclaimer"),
  });
  if (!base.success) return failure(base.error);
  const features = Object.fromEntries(
    FEATURE_KEYS.map((key) => [key, form.get(`feature_${key}`) === "on"]),
  ) as Features;
  return { ok: true, data: { ...base.data, features } };
}

function parseLeadEmails(form: FormData): Parsed<string[]> {
  const emails = read(form, "leadEmails")
    .split(/[\s,;]+/)
    .filter(Boolean);
  return finish(
    z
      .array(z.email("One of the emails is not valid."))
      .max(10, "Use up to 10 emails.")
      .safeParse(emails),
  );
}

// the Contract tab: every fixed paragraph of the sales contract
function parseContract(form: FormData): Parsed<ContractText> {
  return finish(contractTextSchema.safeParse(Object.fromEntries(form)));
}

const reviewSchema = z.object({
  author: text(80).min(1, "Enter the reviewer's name."),
  rating: z
    .preprocess(
      (value) => (value === undefined ? undefined : Number(value)),
      z.number().int().min(1).max(5).optional(),
    )
    .catch(undefined),
  body: text(2000).min(1, "Enter the review text."),
  source: optional(60),
  reviewDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
    .optional(),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

const parseReview = (form: FormData) =>
  finish(
    reviewSchema.safeParse({
      author: read(form, "author"),
      rating: blank(read(form, "rating")),
      body: read(form, "body"),
      source: blank(read(form, "source")),
      reviewDate: blank(read(form, "reviewDate")),
    }),
  );

const teamSchema = z.object({
  name: text(80).min(1, "Enter the person's name."),
  title: optional(80),
  email: z.email("Enter a valid email.").optional(),
  phone: optional(30),
});
export type TeamValues = z.infer<typeof teamSchema>;

const parseTeam = (form: FormData) =>
  finish(
    teamSchema.safeParse({
      name: read(form, "name"),
      title: blank(read(form, "title")),
      email: blank(read(form, "email")),
      phone: blank(read(form, "phone")),
    }),
  );

const pageSchema = z.object({
  title: text(120).min(1, "Enter the page title."),
  contentMd: text(50_000),
});
export type PageValues = z.infer<typeof pageSchema>;

const parsePage = (form: FormData) =>
  finish(
    pageSchema.safeParse({
      title: read(form, "title"),
      contentMd: read(form, "contentMd"),
    }),
  );

export const FORM_PARSERS = {
  profile: parseProfile,
  hours: parseHours,
  branding: parseBranding,
  home: parseHome,
  features: parseFeatures,
  leadEmails: parseLeadEmails,
  contract: parseContract,
  review: parseReview,
  team: parseTeam,
  page: parsePage,
};

export type FormKey = keyof typeof FORM_PARSERS;
export { FEATURE_KEYS, isGoogleMapsUrl, SOCIAL_KEYS };
