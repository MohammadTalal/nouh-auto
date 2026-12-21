import { describe, expect, it } from "vitest";
import { createDealSchema, dealPartsSchema } from "@/lib/validation/deal";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const CAR = "33333333-3333-4333-8333-333333333333";

const deal = {
  saleDate: "2026-12-21",
  dealType: "finance",
  wholesale: false,
  customerId: A,
  coCustomerId: "",
  vehicleId: CAR,
  deliveryDate: "",
  deliveryTime: "",
  managerId: "",
  salesPersonId: "",
};

describe("createDealSchema", () => {
  it("takes a deal with only the buyer and the car", () => {
    expect(createDealSchema.safeParse(deal).success).toBe(true);
  });

  it("needs a buyer, a car and a known deal type", () => {
    expect(
      createDealSchema.safeParse({ ...deal, customerId: "" }).success,
    ).toBe(false);
    expect(createDealSchema.safeParse({ ...deal, vehicleId: "" }).success).toBe(
      false,
    );
    expect(
      createDealSchema.safeParse({ ...deal, dealType: "barter" }).success,
    ).toBe(false);
  });

  it("takes a second buyer, never the same person twice", () => {
    expect(
      createDealSchema.safeParse({ ...deal, coCustomerId: B }).success,
    ).toBe(true);
    const twice = createDealSchema.safeParse({ ...deal, coCustomerId: A });
    expect(twice.success).toBe(false);
    expect(twice.error?.issues[0].path).toEqual(["coCustomerId"]);
  });

  it("checks the delivery date and time", () => {
    const ok = { ...deal, deliveryDate: "2026-12-24", deliveryTime: "14:30" };
    expect(createDealSchema.safeParse(ok).success).toBe(true);
    expect(
      createDealSchema.safeParse({ ...deal, deliveryTime: "25:00" }).success,
    ).toBe(false);
    expect(
      createDealSchema.safeParse({ ...deal, deliveryDate: "24/12/2026" })
        .success,
    ).toBe(false);
  });

  it("takes team members as ids only", () => {
    expect(
      createDealSchema.safeParse({ ...deal, managerId: "Sam" }).success,
    ).toBe(false);
    expect(
      createDealSchema.safeParse({ ...deal, salesPersonId: B }).success,
    ).toBe(true);
  });
});

describe("dealPartsSchema", () => {
  it("takes the type, the wholesale label and an optional second buyer", () => {
    const parts = { dealType: "lease", wholesale: true, coCustomerId: "" };
    expect(dealPartsSchema.safeParse(parts).success).toBe(true);
    expect(
      dealPartsSchema.safeParse({ ...parts, coCustomerId: "x" }).success,
    ).toBe(false);
  });
});
