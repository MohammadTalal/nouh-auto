import { z } from "zod";
import {
  BODY_TYPES,
  COLOURS,
  DRIVETRAINS,
  FUEL_TYPES,
  TRANSMISSIONS,
  VEHICLE_FEATURES,
} from "./constants";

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
    historyReportUrl: z.preprocess(
      blankToUndefined,
      z
        .string()
        .trim()
        .startsWith("https://", "The link must start with https://")
        .max(500)
        .optional(),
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
