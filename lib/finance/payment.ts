export type PaymentInput = {
  priceCents: number;
  tradeInCents: number;
  loanOwedCents: number;
  downPaymentCents: number;
  termMonths: number;
  taxRateBps: number;
  annualRateBps: number;
};

export type PaymentResult = {
  financedCents: number;
  monthlyCents: number;
  biweeklyCents: number;
  weeklyCents: number;
};

// payment for one frequency (payments per year), rounded to the cent
function payment(
  financedCents: number,
  annualRate: number,
  termMonths: number,
  perYear: number,
): number {
  const count = Math.round((termMonths * perYear) / 12);
  if (financedCents === 0 || count === 0) return 0;
  const rate = annualRate / perYear;
  if (rate === 0) return Math.round(financedCents / count);
  return Math.round((financedCents * rate) / (1 - (1 + rate) ** -count));
}

// the payment estimate (SPEC 15); money in cents, rates in basis points
export function calculatePayments(input: PaymentInput): PaymentResult {
  const taxable = Math.max(0, input.priceCents - input.tradeInCents);
  const financedCents = Math.max(
    0,
    Math.round(taxable * (1 + input.taxRateBps / 10_000)) +
      input.loanOwedCents -
      input.downPaymentCents,
  );
  const annualRate = input.annualRateBps / 10_000;
  const pay = (perYear: number) =>
    payment(financedCents, annualRate, input.termMonths, perYear);

  return {
    financedCents,
    monthlyCents: pay(12),
    biweeklyCents: pay(26),
    weeklyCents: pay(52),
  };
}

export type StaffPaymentInput = Omit<PaymentInput, "taxRateBps"> & {
  feesCents: number;
  tax1Bps: number;
  tax2Bps: number;
};

// the admin calculator (SPEC 15): fees are taxed with the price, and both taxes add up
export function calculateStaffPayments(
  input: StaffPaymentInput,
): PaymentResult {
  const { feesCents, tax1Bps, tax2Bps, ...rest } = input;
  return calculatePayments({
    ...rest,
    priceCents: rest.priceCents + feesCents,
    taxRateBps: tax1Bps + tax2Bps,
  });
}
