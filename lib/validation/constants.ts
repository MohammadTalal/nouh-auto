// allowed values for vehicle text fields (SPEC 4.2); checked in Zod, not in the database
export const BODY_TYPES = [
  "sedan",
  "coupe",
  "hatchback",
  "wagon",
  "convertible",
  "suv",
  "minivan",
  "van",
  "truck",
  "other",
] as const;

export const TRANSMISSIONS = ["automatic", "manual", "cvt", "other"] as const;
export const DRIVETRAINS = ["fwd", "rwd", "awd", "4wd"] as const;
export const FUEL_TYPES = [
  "gasoline",
  "diesel",
  "hybrid",
  "plug_in_hybrid",
  "electric",
  "other",
] as const;

export const COLOURS = [
  "Black",
  "White",
  "Silver",
  "Grey",
  "Blue",
  "Red",
  "Burgundy",
  "Green",
  "Teal",
  "Brown",
  "Tan",
  "Beige",
  "Orange",
  "Yellow",
  "Gold",
  "Purple",
  "Other",
] as const;

export const VEHICLE_FEATURES = [
  "Air conditioning",
  "Alloy wheels",
  "Android Auto",
  "Apple CarPlay",
  "Backup camera",
  "Blind spot monitor",
  "Bluetooth",
  "Cruise control",
  "Heated seats",
  "Heated steering wheel",
  "Keyless entry",
  "Leather seats",
  "Navigation",
  "Power windows",
  "Remote start",
  "Sunroof",
  "Third row seating",
  "Tow package",
] as const;

export const VEHICLE_STATUSES = [
  "draft",
  "coming_soon",
  "available",
  "sold",
] as const;

export const MAX_PHOTOS = 30;

const LABELS: Record<string, string> = {
  suv: "SUV",
  cvt: "CVT",
  fwd: "FWD",
  rwd: "RWD",
  awd: "AWD",
  "4wd": "4WD",
  plug_in_hybrid: "Plug-in hybrid",
  coming_soon: "Coming soon",
};

// turns a stored value such as "plug_in_hybrid" into display text
export function labelFor(value: string): string {
  return (
    LABELS[value] ??
    value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ")
  );
}
