// Every line of the sales contract's price calculation (SPEC 24.6).
// Pure functions. All amounts are integer cents; the tax rate is basis points.

export const MAX_EXTRA_LINES = 6;

export type SaleAmounts = {
  sellingPriceCents: number;
  extendedWarrantyCents: number;
  // the blank rows of the contract: a label and an amount each
  extraLines: Array<{ label: string; amountCents: number }>;
  tradeInAllowanceCents: number;
  licenceFeeCents: number;
  gasolineCents: number;
  payoutLienCents: number;
  depositCents: number;
  insuranceCents: number;
  lienRegistrationFeeCents: number;
  taxRateBps: number;
  // true when the sale names a lending institution
  financed: boolean;
};

export type SaleTotals = {
  subTotal1Cents: number;
  netDifferenceCents: number;
  taxCents: number;
  subTotal2Cents: number;
  insuranceTaxCents: number;
  totalBalanceDueCents: number;
  // null prints as a blank line
  netAmountFinancedCents: number | null;
};

// tax on an amount, rounded half up to the cent; nothing on zero or less
export function taxOn(amountCents: number, taxRateBps: number): number {
  if (amountCents <= 0 || taxRateBps <= 0) return 0;
  return Math.floor((amountCents * taxRateBps + 5000) / 10000);
}

export function saleTotals(amounts: SaleAmounts): SaleTotals {
  const extras = amounts.extraLines
    .slice(0, MAX_EXTRA_LINES)
    .reduce((sum, line) => sum + line.amountCents, 0);
  const subTotal1Cents =
    amounts.sellingPriceCents + amounts.extendedWarrantyCents + extras;
  const netDifferenceCents = subTotal1Cents - amounts.tradeInAllowanceCents;
  const taxCents = taxOn(netDifferenceCents, amounts.taxRateBps);
  const subTotal2Cents =
    netDifferenceCents +
    taxCents +
    amounts.licenceFeeCents +
    amounts.gasolineCents +
    amounts.payoutLienCents;
  const insuranceTaxCents = taxOn(amounts.insuranceCents, amounts.taxRateBps);
  const totalBalanceDueCents =
    subTotal2Cents -
    amounts.depositCents +
    amounts.insuranceCents +
    insuranceTaxCents +
    amounts.lienRegistrationFeeCents;
  return {
    subTotal1Cents,
    netDifferenceCents,
    taxCents,
    subTotal2Cents,
    insuranceTaxCents,
    totalBalanceDueCents,
    netAmountFinancedCents: amounts.financed ? totalBalanceDueCents : null,
  };
}

// 600000 to "6,000.00", as the contract prints money
export function contractMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const whole = Math.floor(Math.abs(cents) / 100);
  const rest = String(Math.abs(cents) % 100).padStart(2, "0");
  return `${sign}${whole.toString().replace(/\B(?=(\d{3})+$)/g, ",")}.${rest}`;
}

// "6,000", "$6,000.5" or "6000.50" to 600000; null when it is not an amount
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  if (clean === "") return 0;
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

// 1300 to "13"; 1325 to "13.25"
export function ratePercent(bps: number): string {
  return String(bps / 100);
}
