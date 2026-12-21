import { describe, expect, it } from "vitest";
import { financePlan, parseRate } from "@/lib/finance/deal";
import {
  dealPlan,
  financeShown,
  settleDeal,
  tradeShown,
} from "@/lib/sales/deal-plan";
import { newSaleDetails, saleSchema } from "@/lib/validation/sale";

const start = () =>
  newSaleDetails({
    today: "2026-12-21",
    odometerKm: 50000,
    priceText: "10,000.00",
    disclosures: "",
    salesPersonName: "",
    salesPersonReg: "",
  });

describe("financePlan", () => {
  it("pays off $10,000 at 7.99% over 60 months", () => {
    const plan = financePlan({
      financedCents: 1_000_000,
      annualRateBps: 799,
      termMonths: 60,
      frequency: "monthly",
    });
    expect(plan.count).toBe(60);
    expect(plan.paymentCents).toBe(20272);
    expect(plan.totalCents).toBe(20272 * 60);
    expect(plan.interestCents).toBe(20272 * 60 - 1_000_000);
  });

  it("counts payments by frequency", () => {
    const base = { financedCents: 1_000_000, annualRateBps: 0, termMonths: 60 };
    expect(financePlan({ ...base, frequency: "weekly" }).count).toBe(260);
    expect(financePlan({ ...base, frequency: "biweekly" }).count).toBe(130);
    expect(financePlan({ ...base, frequency: "semimonthly" }).count).toBe(120);
  });

  it("charges no interest at 0% and nothing on nothing", () => {
    const free = financePlan({
      financedCents: 1_000_000,
      annualRateBps: 0,
      termMonths: 48,
      frequency: "monthly",
    });
    expect(free.paymentCents).toBe(20834);
    expect(free.interestCents).toBe(20834 * 48 - 1_000_000);
    const none = financePlan({
      financedCents: 0,
      annualRateBps: 799,
      termMonths: 48,
      frequency: "monthly",
    });
    expect(none.paymentCents).toBe(0);
  });
});

describe("parseRate", () => {
  it("reads a percentage", () => {
    expect(parseRate("7.99")).toBe(799);
    expect(parseRate("7.99 %")).toBe(799);
    expect(parseRate("")).toBe(0);
    expect(parseRate("abc")).toBeNull();
  });
});

describe("deal worksheet", () => {
  it("shows the trade-in when ticked, or on an older draft that has one", () => {
    const fresh = start();
    expect(tradeShown(fresh)).toBe(false);
    expect(tradeShown({ ...fresh, hasTradeIn: true })).toBe(true);
    const older = { ...fresh, hasTradeIn: undefined, tradeMake: "Honda" };
    expect(tradeShown(older)).toBe(true);
  });

  it("clears a trade-in that was unticked", () => {
    const sheet = settleDeal(
      {
        ...start(),
        hasTradeIn: false,
        tradeMake: "Honda",
        tradeInAllowance: "500",
      },
      1300,
    );
    expect(sheet.tradeMake).toBe("");
    expect(sheet.tradeInAllowance).toBe("");
  });

  it("shows financing for finance and lease, or a cash deal with finance values", () => {
    expect(financeShown(start(), "cash")).toBe(false);
    expect(financeShown(start(), "lease")).toBe(true);
    expect(financeShown({ ...start(), lender: "Bank" }, "cash")).toBe(true);
  });

  it("fills the contract's finance boxes from the plan", () => {
    // $10,000 + 13% tax = $11,300 financed
    const sheet = settleDeal(
      { ...start(), financeTermMonths: "60", interestRate: "7.99" },
      1300,
    );
    const plan = dealPlan(sheet, 1300)!;
    expect(sheet.netAmountFinanced).toBe("11,300.00");
    expect(sheet.monthlyPayments).toBe(
      (plan.paymentCents / 100).toLocaleString("en-CA", {
        minimumFractionDigits: 2,
      }),
    );
    expect(sheet.paymentsTerm).toBe("60 monthly over 60 mo");
    expect(saleSchema.parse(sheet)).toEqual(sheet);
  });

  it("leaves typed amounts alone when overridden or without a term", () => {
    const typed = { ...start(), interestRate: "5", monthlyPayments: "300.00" };
    expect(settleDeal(typed, 1300).monthlyPayments).toBe("300.00");
    const override = {
      ...typed,
      financeTermMonths: "60",
      financeOverride: true,
    };
    expect(settleDeal(override, 1300).monthlyPayments).toBe("300.00");
  });
});
