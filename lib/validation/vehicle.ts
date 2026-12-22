import { z } from "zod";
import {
  BODY_TYPES,
  COLOURS,
  DRIVETRAINS,
  FUEL_TYPES,
  TRANSMISSIONS,
  VEHICLE_FEATURES,
} from "./constants";
import {
  ANSWERS,
  BRANDS,
  DISCLOSURE_KEYS,
  type Answer,
  type DisclosureKey,
} from "./disclosures";

const blankToUndefined = (value: unknown) =>
  value === "" || value === null || value === undefined ? undefined : value;

const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max).optional());

const optionalInt = (min: number, max: number, message: string) =>
  z.preprocess(
    (value) => {
      const cleaned = blankToUndefined(value);
      return cleaned === undefined ? undefined : Number(cleaned);
    },
    z
      .number({ error: message })
      .int(message)
      .min(min, message)
      .max(max, message)
      .optional(),
  );

const optionalDecimal = (max: number, message: string) =>
  z.preprocess(
    (value) => {
      const cleaned = blankToUndefined(value);
      return cleaned === undefined ? undefined : Number(cleaned);
    },
    z.number({ error: message }).min(0, message).max(max, message).optional(),
  );

const optionalChoice = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(blankToUndefined, z.enum(values).optional());

// a link to a document or video: https only
const httpsLink = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .startsWith("https://", "The link must start with https://")
    .max(500)
    .optional(),
);

export const MAX_TAGS = 6;
export const MAX_TAG_LENGTH = 24;

// ideas offered when adding a tag; any short tag may be typed
export const TAG_SUGGESTIONS = [
  "Certified",
  "Clean title",
  "One owner",
  "Low km",
  "New arrival",
  "Reduced",
  "Sale",
  "No accidents",
] as const;

// "  clean   title " to "Clean title"; letters, numbers and a few signs
export const tagSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(1, "A tag cannot be empty.")
      .max(MAX_TAG_LENGTH, `A tag has at most ${MAX_TAG_LENGTH} characters.`)
      .regex(
        /^[\p{L}\p{N} &'+!.%$-]+$/u,
        "A tag has letters, numbers and spaces only.",
      ),
  );

// the same tag twice, in any case, is kept once
const tagsSchema = z
  .array(tagSchema)
  .max(MAX_TAGS, `A car has at most ${MAX_TAGS} tags.`)
  .transform((tags) =>
    tags.filter(
      (tag, index) =>
        tags.findIndex((other) => other.toLowerCase() === tag.toLowerCase()) ===
        index,
    ),
  );

// N/A is sent as "" and is not kept
const answersSchema = z
  .partialRecord(z.enum(DISCLOSURE_KEYS), z.enum(["", ...ANSWERS]))
  .transform(
    (answers) =>
      Object.fromEntries(
        Object.entries(answers).filter(([, answer]) => answer !== ""),
      ) as Partial<Record<DisclosureKey, Answer>>,
  );

// every question for the form, N/A as "", so one of its buttons is always on
export function formAnswers(
  answers: Partial<Record<DisclosureKey, Answer>>,
): Partial<Record<DisclosureKey, Answer | "">> {
  return Object.fromEntries(
    DISCLOSURE_KEYS.map((key) => [key, answers[key] ?? ""]),
  );
}

// the one schema for the car form, used in the browser and again on the server
export const vehicleFormSchema = z
  .object({
    stockNumber: z
      .string()
      .trim()
      .min(1, "Enter a stock number.")
      .max(30, "Stock number is too long."),
    vin: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() !== ""
          ? value.trim().toUpperCase()
          : undefined,
      z
        .string()
        .regex(/^[A-HJ-NPR-Z0-9]{17}$/, "A VIN has 17 letters and numbers.")
        .optional(),
    ),
    condition: z.enum(["used", "new"]).default("used"),
    inStockOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the in-stock date."),
    showVin: z.boolean().default(true),
    tags: tagsSchema.default([]),
    year: z.preprocess(
      (value) => Number(value),
      z
        .number({ error: "Enter the year." })
        .int("Enter the year.")
        .min(1900, "Enter a valid year.")
        .max(2100, "Enter a valid year."),
    ),
    make: z.string().trim().min(1, "Enter the make.").max(60),
    model: z.string().trim().min(1, "Enter the model.").max(60),
    trim: optionalText(60),
    bodyType: optionalChoice(BODY_TYPES),
    odometerKm: optionalInt(0, 2_000_000, "Enter the odometer in km."),
    exteriorColor: optionalChoice(COLOURS),
    interiorColor: optionalChoice(COLOURS),
    exteriorColorName: optionalText(40),
    interiorColorName: optionalText(40),
    transmission: optionalChoice(TRANSMISSIONS),
    drivetrain: optionalChoice(DRIVETRAINS),
    fuelType: optionalChoice(FUEL_TYPES),
    engine: optionalText(60),
    cylinders: optionalInt(0, 16, "Enter the number of cylinders."),
    doors: optionalInt(1, 6, "Enter the number of doors."),
    seats: optionalInt(1, 15, "Enter the number of seats."),
    fuelCityL100km: optionalDecimal(99.9, "Enter litres per 100 km."),
    fuelHwyL100km: optionalDecimal(99.9, "Enter litres per 100 km."),
    priceDollars: optionalInt(0, 10_000_000, "Enter the price in dollars."),
    specialPriceDollars: optionalInt(
      0,
      10_000_000,
      "Enter the special price in dollars.",
    ),
    callForPrice: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    description: optionalText(5000),
    features: z.array(z.enum(VEHICLE_FEATURES)).default([]),
    disclosures: optionalText(2000),
    historyReportUrl: httpsLink,
    repairReportUrl: httpsLink,
    windowStickerUrl: httpsLink,
    videoUrl: httpsLink,
    disclosureBrand: z.enum(BRANDS).default("none"),
    disclosureAnswers: answersSchema.default({}),
    appraisalOdometerKm: optionalInt(0, 2_000_000, "Enter the odometer in km."),
    repairsTotalDollars: optionalInt(
      0,
      10_000_000,
      "Enter the total in dollars.",
    ),
  })
  .refine(
    (car) =>
      car.specialPriceDollars === undefined ||
      car.priceDollars === undefined ||
      car.specialPriceDollars < car.priceDollars,
    {
      path: ["specialPriceDollars"],
      message: "The special price must be lower than the price.",
    },
  );

export type VehicleFormInput = z.input<typeof vehicleFormSchema>;
export type VehicleFormValues = z.output<typeof vehicleFormSchema>;

export const vinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-HJ-NPR-Z0-9]{17}$/, "A VIN has 17 letters and numbers.");

export const photoMetaSchema = z.object({
  photoId: z.uuid(),
  ext: z.enum(["webp", "jpg"]),
  width: z.number().int().min(1).max(10000),
  height: z.number().int().min(1).max(10000),
  bytes: z.number().int().min(1).max(12_000_000),
});

export type PhotoMeta = z.infer<typeof photoMetaSchema>;
