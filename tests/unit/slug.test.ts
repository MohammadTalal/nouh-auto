import { describe, expect, it } from "vitest";
import { buildVehicleSlug } from "@/lib/inventory/slug";

describe("buildVehicleSlug", () => {
  it("matches the SPEC example", () => {
    expect(
      buildVehicleSlug({
        year: 2018,
        make: "Honda",
        model: "Civic",
        trim: "LX",
        stockNumber: "A1234",
      }),
    ).toBe("2018-honda-civic-lx-a1234");
  });

  it("drops empty parts and collapses symbols", () => {
    expect(
      buildVehicleSlug({
        year: 2020,
        make: "Mercedes-Benz",
        model: "C 300 / 4MATIC",
        trim: null,
        stockNumber: " B-77 ",
      }),
    ).toBe("2020-mercedes-benz-c-300-4matic-b-77");
  });
});
