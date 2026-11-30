import { describe, expect, it } from "vitest";
import { calculatePayments } from "@/lib/finance/payment";

const dollars = (amount: number) => Math.round(amount * 100);

// the four required cases from SPEC 15, tax 13% in all
const CASES = [
  [20000, 5000, 2000, 1000, 60, 799, 17950.0, 363.88, 167.7, 83.8],
  [15000, 0, 0, 0, 48, 0, 16950.0, 353.13, 162.98, 81.49],
  [10000, 12000, 0, 0, 60, 799, 0, 0, 0, 0],
  [9995, 0, 0, 1500, 36, 949, 9794.35, 313.7, 144.52, 72.2],
] as const;

describe("calculatePayments", () => {
  it.each(CASES)(
    "price %i, trade-in %i, owed %i, down %i, %i months at %i bps",
    (
      price,
      trade,
      owed,
      down,
      term,
      rate,
      financed,
      monthly,
      biweekly,
      weekly,
    ) => {
      expect(
        calculatePayments({
          priceCents: dollars(price),
          tradeInCents: dollars(trade),
          loanOwedCents: dollars(owed),
          downPaymentCents: dollars(down),
          termMonths: term,
          taxRateBps: 1300,
          annualRateBps: rate,
        }),
      ).toEqual({
        financedCents: dollars(financed),
        monthlyCents: dollars(monthly),
        biweeklyCents: dollars(biweekly),
        weeklyCents: dollars(weekly),
      });
    },
  );
});
