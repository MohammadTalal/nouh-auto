type SlugParts = {
  year: number;
  make: string;
  model: string;
  trim?: string | null;
  stockNumber: string;
};

// builds "2018-honda-civic-lx-a1234" (SPEC 9.2)
export function buildVehicleSlug(parts: SlugParts): string {
  return [parts.year, parts.make, parts.model, parts.trim, parts.stockNumber]
    .map((part) =>
      String(part ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    )
    .filter(Boolean)
    .join("-");
}
