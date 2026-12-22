// The disclosure questions an Ontario dealer answers for each car, and the
// rules for the answers. Stored in vehicles.disclosure_details.
import { z } from "zod";

export const DISCLOSURE_QUESTIONS = [
  { key: "vin_checked", label: "Manufacturer's original VIN checked?" },
  {
    key: "warranty_cancelled",
    label: "Original manufacturer warranty cancelled?",
  },
  { key: "out_of_province", label: "Out of province vehicle?" },
  { key: "from_usa", label: "Vehicle from the USA?" },
  { key: "off_lease", label: "Off lease?" },
  { key: "write_off", label: "Total write-off by an insurer?" },
  { key: "theft_recovery", label: "Theft recovery?" },
  { key: "daily_rental", label: "Daily rental?" },
  { key: "taxi", label: "Taxi or limo?" },
  { key: "fire_damage", label: "Fire damaged?" },
  { key: "emergency", label: "Ambulance or emergency vehicle?" },
  { key: "water_damage", label: "Water damaged?" },
  { key: "panels_replaced", label: "Panels replaced or painted?" },
  { key: "police", label: "Police cruiser?" },
  {
    key: "other_damage",
    label: "Has the vehicle had other damage and repair?",
  },
  { key: "odometer_rolled_back", label: "Odometer replaced or rolled back?" },
  { key: "odometer_faulty", label: "Odometer faulty?" },
  { key: "frame_repairs", label: "Do the frame or suspension need repairs?" },
  { key: "transmission_repairs", label: "Does the transmission need repairs?" },
  { key: "engine_repairs", label: "Does the engine need repairs?" },
  {
    key: "structural_damage",
    label: "Is there structural damage that needs repairs?",
  },
  { key: "powertrain_repairs", label: "Does the power train need repairs?" },
  { key: "fuel_system_repairs", label: "Does the fuel system need repairs?" },
  { key: "electrical_repairs", label: "Do electrical parts need repairs?" },
  { key: "ac_repairs", label: "Does the air conditioning need repairs?" },
  { key: "computer_repairs", label: "Does the computer need repairs?" },
  { key: "abs_repairs", label: "Do the anti-lock brakes need repairs?" },
  { key: "airbag_repairs", label: "Do the airbags need repairs?" },
  {
    key: "emissions_repairs",
    label: "Does the pollution control need repairs?",
  },
  {
    key: "structural_alteration",
    label: "Are repairs needed because of a structural change?",
  },
  {
    key: "windshield_repairs",
    label: "Is there windshield damage that needs repairs?",
  },
  { key: "repairs_over_3000", label: "Previous repairs over $3,000?" },
  {
    key: "badges_changed",
    label: "Have any original badges or decals been changed?",
  },
  {
    key: "spec_changed",
    label: "Has the manufacturer's production specification been changed?",
  },
  { key: "adjacent_panels", label: "Do adjacent panels need repairs?" },
] as const;

export type DisclosureKey = (typeof DISCLOSURE_QUESTIONS)[number]["key"];

export const DISCLOSURE_KEYS = DISCLOSURE_QUESTIONS.map(
  (question) => question.key,
) as [DisclosureKey, ...DisclosureKey[]];

// a branded car: none, or the Ontario brands
export const BRANDS = ["none", "rebuilt", "salvage", "irreparable"] as const;
export type Brand = (typeof BRANDS)[number];

export const BRAND_LABEL: Record<Brand, string> = {
  none: "N/A",
  rebuilt: "Rebuilt",
  salvage: "Salvage",
  irreparable: "Irreparable",
};

// unanswered questions are N/A and are not stored
export const ANSWERS = ["yes", "no"] as const;
export type Answer = (typeof ANSWERS)[number];

// what is stored; old cars have {} and read as all N/A
export const disclosureDetailsSchema = z.object({
  brand: z.enum(BRANDS).catch("none").default("none"),
  // only known questions answered yes or no are kept; N/A and the rest drop
  answers: z
    .preprocess(
      (value) =>
        value && typeof value === "object"
          ? Object.fromEntries(
              Object.entries(value).filter(
                ([key, answer]) =>
                  (DISCLOSURE_KEYS as readonly string[]).includes(key) &&
                  (answer === "yes" || answer === "no"),
              ),
            )
          : {},
      z.partialRecord(z.enum(DISCLOSURE_KEYS), z.enum(ANSWERS)),
    )
    .default({}),
  appraisalOdometerKm: z
    .number()
    .int()
    .min(0)
    .max(2_000_000)
    .nullable()
    .catch(null)
    .default(null),
  repairsTotalCents: z
    .number()
    .int()
    .min(0)
    .max(1_000_000_000)
    .nullable()
    .catch(null)
    .default(null),
});

export type DisclosureDetails = z.infer<typeof disclosureDetailsSchema>;

// stored JSON to details; anything unreadable is dropped, never shown
export function readDisclosureDetails(value: unknown): DisclosureDetails {
  const parsed = disclosureDetailsSchema.safeParse(value ?? {});
  return parsed.success
    ? parsed.data
    : {
        brand: "none",
        answers: {},
        appraisalOdometerKm: null,
        repairsTotalCents: null,
      };
}

// the questions answered "yes", in the order of the list
export function yesAnswers(details: DisclosureDetails): string[] {
  return DISCLOSURE_QUESTIONS.filter(
    (question) => details.answers[question.key] === "yes",
  ).map((question) => question.label);
}

// "Previous repairs over $3,000?" to "Previous repairs over $3,000"
const statement = (label: string) => label.replace(/\?$/, "");

// The full disclosure written from the answers, for staff to check and edit.
export function disclosureTemplate(
  details: DisclosureDetails,
  formatMoney: (cents: number) => string,
): string {
  const lines: string[] = [];
  if (details.brand !== "none") {
    lines.push(`This vehicle is branded ${BRAND_LABEL[details.brand]}.`);
  }
  for (const label of yesAnswers(details))
    lines.push(`${statement(label)}: yes.`);
  if (details.repairsTotalCents) {
    lines.push(
      `Total cost of all damage and repairs: ${formatMoney(details.repairsTotalCents)}.`,
    );
  }
  // nothing answered: nothing is written, so nothing is claimed
  return lines.join("\n");
}
