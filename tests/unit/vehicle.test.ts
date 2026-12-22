import { describe, expect, it } from "vitest";
import {
  dealerAssetPath,
  isDealerAssetPath,
  vehiclePhotoPaths,
} from "@/lib/storage/paths";
import { photoMetaSchema, vehicleFormSchema } from "@/lib/validation/vehicle";

const base = {
  stockNumber: "A1234",
  year: "2018",
  make: "Honda",
  model: "Civic",
  inStockOn: "2026-12-01",
  callForPrice: false,
  isFeatured: false,
  features: [],
};

describe("vehicleFormSchema", () => {
  it("keeps tags tidy: trimmed, once each, at most six", () => {
    const car = vehicleFormSchema.parse({
      ...base,
      tags: ["  Certified ", "certified", "Clean   title"],
    });
    expect(car.tags).toEqual(["Certified", "Clean title"]);
    expect(car.condition).toBe("used");
    expect(car.showVin).toBe(true);
    const seven = ["A", "B", "C", "D", "E", "F", "G"];
    expect(vehicleFormSchema.safeParse({ ...base, tags: seven }).success).toBe(
      false,
    );
    expect(
      vehicleFormSchema.safeParse({ ...base, tags: ["<script>"] }).success,
    ).toBe(false);
    expect(
      vehicleFormSchema.safeParse({ ...base, tags: ["x".repeat(25)] }).success,
    ).toBe(false);
  });

  it("keeps only yes and no disclosure answers", () => {
    const car = vehicleFormSchema.parse({
      ...base,
      disclosureBrand: "rebuilt",
      disclosureAnswers: { off_lease: "yes", taxi: "no", police: "" },
      repairsTotalDollars: "3500",
    });
    expect(car.disclosureAnswers).toEqual({ off_lease: "yes", taxi: "no" });
    expect(car.disclosureBrand).toBe("rebuilt");
    expect(car.repairsTotalDollars).toBe(3500);
    expect(
      vehicleFormSchema.safeParse({
        ...base,
        disclosureAnswers: { not_a_question: "yes" },
      }).success,
    ).toBe(false);
  });

  it("needs an in-stock date and https links", () => {
    expect(
      vehicleFormSchema.safeParse({ ...base, inStockOn: "" }).success,
    ).toBe(false);
    expect(
      vehicleFormSchema.safeParse({ ...base, videoUrl: "http://x.test/v" })
        .success,
    ).toBe(false);
    expect(
      vehicleFormSchema.parse({ ...base, videoUrl: "https://x.test/v" })
        .videoUrl,
    ).toBe("https://x.test/v");
  });

  it("turns form text into numbers and leaves blanks empty", () => {
    const car = vehicleFormSchema.parse({
      ...base,
      priceDollars: "18995",
      odometerKm: "",
      vin: " 2hgfc2f51mh011785 ",
      trim: "",
    });
    expect(car.year).toBe(2018);
    expect(car.priceDollars).toBe(18995);
    expect(car.odometerKm).toBeUndefined();
    expect(car.vin).toBe("2HGFC2F51MH011785");
    expect(car.trim).toBeUndefined();
  });

  it("needs a stock number, year, make and model", () => {
    for (const missing of ["stockNumber", "year", "make", "model"]) {
      expect(
        vehicleFormSchema.safeParse({ ...base, [missing]: "" }).success,
        missing,
      ).toBe(false);
    }
  });

  it("rejects a special price that is not lower than the price", () => {
    const parsed = vehicleFormSchema.safeParse({
      ...base,
      priceDollars: "10000",
      specialPriceDollars: "10000",
    });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0].message).toBe(
      "The special price must be lower than the price.",
    );
  });

  it("rejects a bad VIN, an unknown feature and a link that is not https", () => {
    expect(vehicleFormSchema.safeParse({ ...base, vin: "123" }).success).toBe(
      false,
    );
    expect(
      vehicleFormSchema.safeParse({ ...base, features: ["Flux capacitor"] })
        .success,
    ).toBe(false);
    expect(
      vehicleFormSchema.safeParse({
        ...base,
        historyReportUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("rejects a body type that is not on the list", () => {
    expect(
      vehicleFormSchema.safeParse({ ...base, bodyType: "spaceship" }).success,
    ).toBe(false);
    expect(vehicleFormSchema.parse({ ...base, bodyType: "suv" }).bodyType).toBe(
      "suv",
    );
  });
});

describe("storage paths", () => {
  const dealer = "11111111-1111-4111-8111-111111111111";
  const other = "22222222-2222-4222-8222-222222222222";

  it("builds photo paths inside the dealer's folder", () => {
    expect(vehiclePhotoPaths(dealer, "car", "photo", "webp")).toEqual({
      full: `${dealer}/car/photo-full.webp`,
      thumb: `${dealer}/car/photo-thumb.webp`,
    });
  });

  it("accepts only this dealer's asset of the right kind", () => {
    const logo = dealerAssetPath(dealer, "logo", "png");
    expect(isDealerAssetPath(logo, dealer, "logo")).toBe(true);
    expect(isDealerAssetPath(logo, other, "logo")).toBe(false);
    expect(isDealerAssetPath(logo, dealer, "hero")).toBe(false);
    expect(isDealerAssetPath(`${dealer}/logo-1.exe`, dealer, "logo")).toBe(
      false,
    );
    expect(
      isDealerAssetPath(
        `${dealer}/logo-1700000000000.png/../x`,
        dealer,
        "logo",
      ),
    ).toBe(false);
  });

  it("limits photo details to sane values", () => {
    const meta = {
      photoId: "3f0f4a52-7c0b-4d4e-9a53-0d1d6c1f2b11",
      ext: "webp",
      width: 1600,
      height: 1200,
      bytes: 200000,
    };
    expect(photoMetaSchema.safeParse(meta).success).toBe(true);
    expect(photoMetaSchema.safeParse({ ...meta, ext: "svg" }).success).toBe(
      false,
    );
    expect(
      photoMetaSchema.safeParse({ ...meta, bytes: 99_000_000 }).success,
    ).toBe(false);
  });
});
