import { describe, expect, it } from "vitest";
import { findVin, vinCheckDigitOk } from "@/lib/vin/find";

// a VIN often used in examples, with a correct check digit
const VIN = "1HGCM82633A004352";

describe("VIN check digit", () => {
  it("passes a real VIN and fails one with a changed letter", () => {
    expect(vinCheckDigitOk(VIN)).toBe(true);
    expect(vinCheckDigitOk("1HGCM82633A004353")).toBe(false);
    expect(vinCheckDigitOk("1HGCM8263")).toBe(false);
  });
});

describe("findVin", () => {
  it("reads a barcode that is just the VIN, with or without the import I", () => {
    expect(findVin(VIN)).toBe(VIN);
    expect(findVin(`I${VIN}`)).toBe(VIN);
    expect(findVin(` ${VIN.toLowerCase()} `)).toBe(VIN);
  });

  it("finds the VIN among other text when its check digit is right", () => {
    expect(findVin(`VIN:${VIN};MFG 03/2003`)).toBe(VIN);
  });

  it("takes nothing from a code that only looks like a VIN", () => {
    expect(findVin("PART 1HGCM82633A004353 LOT 7")).toBeNull();
    expect(findVin("https://example.test/a")).toBeNull();
    expect(findVin("")).toBeNull();
    // I, O and Q are never in a VIN
    expect(findVin("1HGCM82633A00435O")).toBeNull();
  });
});
