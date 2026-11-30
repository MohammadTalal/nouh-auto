import type {
  BODY_TYPES,
  DRIVETRAINS,
  FUEL_TYPES,
  TRANSMISSIONS,
} from "@/lib/validation/constants";

export type VpicResult = Record<string, string | null | undefined>;

export type DecodedVin = {
  year?: number;
  make?: string;
  model?: string;
  trim?: string;
  bodyType?: (typeof BODY_TYPES)[number];
  drivetrain?: (typeof DRIVETRAINS)[number];
  fuelType?: (typeof FUEL_TYPES)[number];
  transmission?: (typeof TRANSMISSIONS)[number];
  cylinders?: number;
  engine?: string;
  doors?: number;
  seats?: number;
};

const KEEP_UPPER = new Set(["BMW", "GMC", "MINI", "RAM"]);

const text = (value: string | null | undefined) => (value ?? "").trim();
const has = (value: string, part: string) => value.toLowerCase().includes(part);
const whole = (value: string | null | undefined) => {
  const parsed = Number.parseInt(text(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

// "MERCEDES-BENZ" to "Mercedes-Benz"
function displayCase(make: string): string {
  if (KEEP_UPPER.has(make.toUpperCase())) return make.toUpperCase();
  return make
    .toLowerCase()
    .replace(
      /(^|[\s-])([a-z])/g,
      (_, gap, letter) => gap + letter.toUpperCase(),
    );
}

function bodyType(value: string): DecodedVin["bodyType"] {
  if (!value) return undefined;
  if (has(value, "sport utility")) return "suv";
  if (has(value, "minivan")) return "minivan";
  if (has(value, "pickup")) return "truck";
  if (has(value, "convertible") || has(value, "cabriolet"))
    return "convertible";
  if (has(value, "hatchback")) return "hatchback";
  if (has(value, "wagon")) return "wagon";
  if (has(value, "coupe")) return "coupe";
  if (has(value, "sedan")) return "sedan";
  if (has(value, "van")) return "van";
  return undefined;
}

function drivetrain(value: string): DecodedVin["drivetrain"] {
  if (!value) return undefined;
  if (has(value, "4wd") || has(value, "4x4") || has(value, "four-wheel"))
    return "4wd";
  if (has(value, "awd") || has(value, "all-wheel")) return "awd";
  if (has(value, "fwd") || has(value, "front-wheel")) return "fwd";
  if (has(value, "rwd") || has(value, "rear-wheel")) return "rwd";
  return undefined;
}

// hybrid and plug-in hybrid are detected before gasoline
function fuelType(result: VpicResult): DecodedVin["fuelType"] {
  const primary = text(result.FuelTypePrimary);
  const secondary = text(result.FuelTypeSecondary);
  const level = text(result.ElectrificationLevel);
  if (has(level, "phev") || has(level, "plug-in")) return "plug_in_hybrid";
  if (has(level, "hev") || has(level, "hybrid")) return "hybrid";
  if (has(level, "bev") || has(primary, "electric")) {
    return secondary && !has(secondary, "electric") ? "hybrid" : "electric";
  }
  if (has(secondary, "electric")) return "hybrid";
  if (has(primary, "diesel")) return "diesel";
  if (has(primary, "gasoline")) return "gasoline";
  return primary ? "other" : undefined;
}

function transmission(value: string): DecodedVin["transmission"] {
  if (!value) return undefined;
  if (has(value, "cvt") || has(value, "continuously")) return "cvt";
  if (has(value, "manual")) return "manual";
  if (has(value, "automatic")) return "automatic";
  return "other";
}

// "2.0L I4" from displacement, layout and cylinder count
function engine(result: VpicResult): string | undefined {
  const litres = Number.parseFloat(text(result.DisplacementL));
  const layout = text(result.EngineConfiguration);
  const cylinders = whole(result.EngineCylinders);
  const letter = has(layout, "in-line")
    ? "I"
    : has(layout, "v-shaped")
      ? "V"
      : has(layout, "opposed") || has(layout, "boxer")
        ? "H"
        : has(layout, "w-shaped")
          ? "W"
          : "";
  const parts = [
    Number.isFinite(litres) && litres > 0 ? `${litres.toFixed(1)}L` : "",
    letter && cylinders ? `${letter}${cylinders}` : "",
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

// maps one vPIC result to our fields; a field stays empty when nothing matches (SPEC 11)
export function mapVpicResult(result: VpicResult): DecodedVin {
  const make = text(result.Make);
  const decoded: DecodedVin = {
    year: whole(result.ModelYear),
    make: make ? displayCase(make) : undefined,
    model: text(result.Model) || undefined,
    trim: text(result.Trim) || text(result.Series) || undefined,
    bodyType: bodyType(text(result.BodyClass)),
    drivetrain: drivetrain(text(result.DriveType)),
    fuelType: fuelType(result),
    transmission: transmission(text(result.TransmissionStyle)),
    cylinders: whole(result.EngineCylinders),
    engine: engine(result),
    doors: whole(result.Doors),
    seats: whole(result.Seats),
  };
  return Object.fromEntries(
    Object.entries(decoded).filter(([, value]) => value !== undefined),
  ) as DecodedVin;
}

// true when vPIC decoded the VIN without an error code
export function isVpicSuccess(result: VpicResult | undefined): boolean {
  return Boolean(result) && text(result?.ErrorCode).split(",")[0] === "0";
}
