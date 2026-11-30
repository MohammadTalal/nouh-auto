import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isVpicSuccess, mapVpicResult, type VpicResult } from "@/lib/vin/map";

// recorded vPIC responses; the live service is never called in tests
function fixture(vin: string): VpicResult {
  const body = JSON.parse(
    readFileSync(`tests/fixtures/vpic-${vin}.json`, "utf8"),
  ) as { Results: VpicResult[] };
  return body.Results[0];
}

describe("mapVpicResult", () => {
  it("maps a 2021 Honda Civic", () => {
    const result = fixture("2HGFC2F51MH011785");
    expect(isVpicSuccess(result)).toBe(true);
    expect(mapVpicResult(result)).toEqual({
      year: 2021,
      make: "Honda",
      model: "Civic",
      trim: "LX",
      bodyType: "sedan",
      fuelType: "gasoline",
      transmission: "cvt",
      cylinders: 4,
      engine: "2.0L I4",
      doors: 4,
      seats: 5,
    });
  });

  it("maps a 2015 Mazda3 and leaves unknown fields empty", () => {
    const decoded = mapVpicResult(fixture("3MZBM1V74FM214095"));
    expect(decoded).toMatchObject({
      year: 2015,
      make: "Mazda",
      model: "Mazda3",
      trim: "Touring/GS",
      bodyType: "sedan",
      engine: "2.0L I4",
    });
    expect(decoded.transmission).toBeUndefined();
    expect(decoded.seats).toBeUndefined();
    expect(decoded.drivetrain).toBeUndefined();
  });

  it("maps body, drive and fuel wording", () => {
    const decoded = mapVpicResult({
      Make: "MERCEDES-BENZ",
      BodyClass: "Sport Utility Vehicle (SUV)/Multi-Purpose Vehicle (MPV)",
      DriveType: "4WD/4-Wheel Drive/4x4",
      FuelTypePrimary: "Gasoline",
      FuelTypeSecondary: "Electric",
      ElectrificationLevel: "PHEV (Plug-in Hybrid Electric Vehicle)",
      Series: "GLE",
    });
    expect(decoded).toEqual({
      make: "Mercedes-Benz",
      trim: "GLE",
      bodyType: "suv",
      drivetrain: "4wd",
      fuelType: "plug_in_hybrid",
    });
  });

  it("detects a hybrid before gasoline and a pickup as a truck", () => {
    expect(
      mapVpicResult({
        FuelTypePrimary: "Gasoline",
        ElectrificationLevel: "Strong HEV (Hybrid Electric Vehicle)",
        BodyClass: "Pickup",
      }),
    ).toEqual({ fuelType: "hybrid", bodyType: "truck" });
  });

  it("treats an error code as a failure", () => {
    expect(isVpicSuccess({ ErrorCode: "1,11" })).toBe(false);
    expect(isVpicSuccess(undefined)).toBe(false);
  });
});
