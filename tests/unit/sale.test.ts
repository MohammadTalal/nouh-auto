import { describe, expect, it } from "vitest";
import { contractDate } from "@/lib/dates";
import {
  contractMoney,
  parseMoney,
  ratePercent,
  saleTotals,
  taxOn,
  type SaleAmounts,
} from "@/lib/finance/sale";

const nothing: SaleAmounts = {
  sellingPriceCents: 0,
  extendedWarrantyCents: 0,
  extraLines: [],
  tradeInAllowanceCents: 0,
  licenceFeeCents: 0,
  gasolineCents: 0,
  payoutLienCents: 0,
  depositCents: 0,
  insuranceCents: 0,
  lienRegistrationFeeCents: 0,
  taxRateBps: 1300,
  financed: false,
};

describe("saleTotals", () => {
  it("works out the test case: 6,000.00 at 13%", () => {
    const totals = saleTotals({ ...nothing, sellingPriceCents: 600000 });
    expect(totals).toEqual({
      subTotal1Cents: 600000,
      netDifferenceCents: 600000,
      taxCents: 78000,
      subTotal2Cents: 678000,
      insuranceTaxCents: 0,
      totalBalanceDueCents: 678000,
      netAmountFinancedCents: null,
    });
  });

  it("uses every line", () => {
    const totals = saleTotals({
      ...nothing,
      sellingPriceCents: 2000000,
      extendedWarrantyCents: 150000,
      extraLines: [
        { label: "Winter tires", amountCents: 80000 },
        { label: "Safety", amountCents: 20000 },
      ],
      tradeInAllowanceCents: 500000,
      licenceFeeCents: 5900,
      gasolineCents: 4000,
      payoutLienCents: 300000,
      depositCents: 100000,
      insuranceCents: 10000,
      lienRegistrationFeeCents: 7500,
      financed: true,
    });
    expect(totals.subTotal1Cents).toBe(2250000);
    expect(totals.netDifferenceCents).toBe(1750000);
    expect(totals.taxCents).toBe(227500);
    // 17,500.00 + 2,275.00 + 59.00 + 40.00 + 3,000.00
    expect(totals.subTotal2Cents).toBe(2287400);
    expect(totals.insuranceTaxCents).toBe(1300);
    // 22,874.00 - 1,000.00 + 100.00 + 13.00 + 75.00
    expect(totals.totalBalanceDueCents).toBe(2206200);
    expect(totals.netAmountFinancedCents).toBe(2206200);
  });

  it("counts six extra lines and no more", () => {
    const extraLines = Array.from({ length: 8 }, () => ({
      label: "x",
      amountCents: 100,
    }));
    expect(saleTotals({ ...nothing, extraLines }).subTotal1Cents).toBe(600);
  });

  it("charges no tax when the trade-in is worth more than the car", () => {
    const totals = saleTotals({
      ...nothing,
      sellingPriceCents: 500000,
      tradeInAllowanceCents: 700000,
    });
    expect(totals.netDifferenceCents).toBe(-200000);
    expect(totals.taxCents).toBe(0);
    expect(totals.totalBalanceDueCents).toBe(-200000);
  });
});

describe("taxOn", () => {
  it("rounds half up to the cent", () => {
    expect(taxOn(50, 1300)).toBe(7); // 6.5
    expect(taxOn(49, 1300)).toBe(6); // 6.37
    expect(taxOn(999999, 1300)).toBe(130000); // 129,999.87
    expect(taxOn(100000, 0)).toBe(0);
  });
});

describe("contract formats", () => {
  it("prints money as 6,000.00", () => {
    expect(contractMoney(600000)).toBe("6,000.00");
    expect(contractMoney(0)).toBe("0.00");
    expect(contractMoney(5)).toBe("0.05");
    expect(contractMoney(123456789)).toBe("1,234,567.89");
    expect(contractMoney(-200000)).toBe("-2,000.00");
  });

  it("reads typed money", () => {
    expect(parseMoney("6,000.00")).toBe(600000);
    expect(parseMoney("$6000")).toBe(600000);
    expect(parseMoney("12.5")).toBe(1250);
    expect(parseMoney("")).toBe(0);
    expect(parseMoney("12.345")).toBeNull();
    expect(parseMoney("-5")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
  });

  it("prints a rate and a date", () => {
    expect(ratePercent(1300)).toBe("13");
    expect(ratePercent(1325)).toBe("13.25");
    expect(contractDate("2026-12-01")).toBe("12/01/2026");
    expect(contractDate("")).toBe("");
    expect(contractDate("not a date")).toBe("");
  });
});
