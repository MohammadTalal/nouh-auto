import { z } from "zod";

export const LEAD_MODES = [
  "contact",
  "vehicle_inquiry",
  "test_drive",
  "trade_in",
] as const;
export type LeadMode = (typeof LEAD_MODES)[number];

export const PREFERRED_TIMES = ["morning", "afternoon", "evening"] as const;
export const CONDITIONS = ["excellent", "good", "fair", "poor"] as const;
export const TEST_DRIVE_DAYS_AHEAD = 60;

const blank = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;
const optionalText = (max: number) =>
  z.preprocess(
    blank,
    z.string().trim().max(max, "That is too long.").optional(),
  );
const whole = (min: number, max: number, message: string) =>
  z.preprocess(
    (value) => (blank(value) === undefined ? undefined : Number(value)),
    z
      .number({ error: message })
      .int(message)
      .min(min, message)
      .max(max, message),
  );

const shared = {
  name: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(100, "That name is too long."),
  email: z.preprocess(blank, z.email("Enter a valid email.").optional()),
  phone: z.preprocess(
    blank,
    z
      .string()
      .trim()
      .regex(/^[\d\s()+.-]{7,25}$/, "Enter a valid phone number.")
      .optional(),
  ),
  message: optionalText(2000),
  consent: z.literal(true, "Please tick the box so we can contact you."),
  company: z.string().max(200).optional(), // honeypot: people never see this field
};

const vehicleId = z.uuid("Choose a car.");

const modes = z.discriminatedUnion("mode", [
  z.object({
    ...shared,
    mode: z.literal("contact"),
    message: z
      .string()
      .trim()
      .min(1, "Enter your message.")
      .max(2000, "That is too long."),
  }),
  z.object({ ...shared, mode: z.literal("vehicle_inquiry"), vehicleId }),
  z.object({
    ...shared,
    mode: z.literal("test_drive"),
    vehicleId: z.preprocess(blank, vehicleId.optional()),
    preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
    preferredTime: z.enum(PREFERRED_TIMES, "Choose a time of day."),
  }),
  z.object({
    ...shared,
    mode: z.literal("trade_in"),
    tradeYear: whole(1950, 2100, "Enter the year of your car."),
    tradeMake: z.string().trim().min(1, "Enter the make.").max(60),
    tradeModel: z.string().trim().min(1, "Enter the model.").max(60),
    tradeTrim: optionalText(60),
    tradeOdometerKm: whole(0, 2_000_000, "Enter the odometer in km."),
    condition: z.enum(CONDITIONS, "Choose the condition."),
    tradeVin: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() !== ""
          ? value.trim().toUpperCase()
          : undefined,
      z
        .string()
        .regex(/^[A-HJ-NPR-Z0-9]{17}$/, "A VIN has 17 letters and numbers.")
        .optional(),
    ),
    notes: optionalText(1000),
  }),
]);

// the one schema for every lead form (SPEC 14); the server validates again
export const leadSchema = modes.refine((lead) => lead.email || lead.phone, {
  path: ["email"],
  message: "Enter an email or a phone number.",
});

export type LeadValues = z.infer<typeof leadSchema>;

// "YYYY-MM-DD" for a date in the given time zone
export function dateInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

// true when the date is from today to 60 days ahead (dates as "YYYY-MM-DD")
export function isTestDriveDate(date: string, today: string): boolean {
  const last = new Date(`${today}T00:00:00Z`);
  last.setUTCDate(last.getUTCDate() + TEST_DRIVE_DAYS_AHEAD);
  return date >= today && date <= last.toISOString().slice(0, 10);
}

// the extra fields each mode stores in leads.details
export function leadDetails(lead: LeadValues): Record<string, string | number> {
  const entries: Array<[string, string | number | undefined]> =
    lead.mode === "test_drive"
      ? [
          ["preferredDate", lead.preferredDate],
          ["preferredTime", lead.preferredTime],
        ]
      : lead.mode === "trade_in"
        ? [
            ["year", lead.tradeYear],
            ["make", lead.tradeMake],
            ["model", lead.tradeModel],
            ["trim", lead.tradeTrim],
            ["odometerKm", lead.tradeOdometerKm],
            ["condition", lead.condition],
            ["vin", lead.tradeVin],
            ["notes", lead.notes],
          ]
        : [];
  return Object.fromEntries(
    entries.filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined,
    ),
  );
}
