import { describe, expect, it } from "vitest";
import {
  calculatePayments,
  calculateStaffPayments,
} from "@/lib/finance/payment";

const base = {
  priceCents: 1_900_000,
  tradeInCents: 500_000,
  loanOwedCents: 200_000,
  downPaymentCents: 100_000,
  termMonths: 60,
  annualRateBps: 799,
};

describe("calculateStaffPayments", () => {
  it("matches the SPEC case when fees and taxes are split", () => {
    // $19,000 + $1,000 fees, 10% + 3% tax = the SPEC's $20,000 at 13%
    const result = calculateStaffPayments({
      ...base,
      feesCents: 100_000,
      tax1Bps: 1000,
      tax2Bps: 300,
    });
    expect(result).toEqual({
      financedCents: 1_795_000,
      monthlyCents: 36_388,
      biweeklyCents: 16_770,
      weeklyCents: 8_380,
    });
  });

  it("with no fees and no second tax, is the public calculator", () => {
    expect(
      calculateStaffPayments({
        ...base,
        feesCents: 0,
        tax1Bps: 1300,
        tax2Bps: 0,
      }),
    ).toEqual(calculatePayments({ ...base, taxRateBps: 1300 }));
  });

  it("pays nothing over a term of zero months", () => {
    const result = calculateStaffPayments({
      ...base,
      termMonths: 0,
      feesCents: 0,
      tax1Bps: 1300,
      tax2Bps: 0,
    });
    expect(result.monthlyCents).toBe(0);
    expect(result.financedCents).toBeGreaterThan(0);
  });
});
