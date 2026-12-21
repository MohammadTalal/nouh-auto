// The finance plan of a deal (SPEC 29): payment, number of payments, interest.
// Pure functions. Money is integer cents; the rate is basis points.

export const FREQUENCIES = [
  "weekly",
  "biweekly",
  "semimonthly",
  "monthly",
] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  semimonthly: "Semi-monthly",
  monthly: "Monthly",
};

export const PER_YEAR: Record<Frequency, number> = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
};

export type FinancePlan = {
  count: number;
  paymentCents: number;
  totalCents: number;
  interestCents: number;
};

// equal payments that pay off the amount financed over the term
export function financePlan(input: {
  financedCents: number;
  annualRateBps: number;
  termMonths: number;
  frequency: Frequency;
}): FinancePlan {
  const perYear = PER_YEAR[input.frequency];
  const count = Math.round((input.termMonths * perYear) / 12);
  const financed = Math.max(0, input.financedCents);
  if (count <= 0 || financed === 0) {
    return {
      count: Math.max(0, count),
      paymentCents: 0,
      totalCents: 0,
      interestCents: 0,
    };
  }
  const rate = Math.max(0, input.annualRateBps) / 10_000 / perYear;
  const paymentCents =
    rate === 0
      ? Math.ceil(financed / count)
      : Math.round((financed * rate) / (1 - (1 + rate) ** -count));
  const totalCents = paymentCents * count;
  return {
    count,
    paymentCents,
    totalCents,
    interestCents: Math.max(0, totalCents - financed),
  };
}

// "7.99" or "7.99%" to 799; null when it is not a rate
export function parseRate(text: string): number | null {
  const clean = text.replace(/[%\s]/g, "");
  if (clean === "") return 0;
  const match = /^(\d{1,2})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
