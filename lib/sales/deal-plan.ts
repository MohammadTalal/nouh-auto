// What a deal's worksheet works out for staff (SPEC 29). Pure.
// The browser shows it as they type; the server applies it again on save.
import {
  financePlan,
  FREQUENCY_LABEL,
  parseRate,
  type FinancePlan,
} from "@/lib/finance/deal";
import { contractMoney, saleTotals } from "@/lib/finance/sale";
import type { DealType } from "@/lib/validation/deal";
import { saleAmounts, type SaleDetails } from "@/lib/validation/sale";

const TRADE_TEXT = [
  "tradeYear",
  "tradeMake",
  "tradeModel",
  "tradeTrim",
  "tradeColour",
  "tradeVin",
  "tradeDistance",
  "tradeOwingTo",
  "tradeLien",
  "tradeInAllowance",
  "payoutLien",
] as const satisfies ReadonlyArray<keyof SaleDetails>;

const FINANCE_TEXT = [
  "monthlyPayments",
  "interestRate",
  "paymentStartDate",
  "totalPayment",
  "paymentsTerm",
  "lender",
  "netAmountFinanced",
  "financeTermMonths",
] as const satisfies ReadonlyArray<keyof SaleDetails>;

// the trade-in part shows when ticked, or on an older draft that has a trade-in
export function tradeShown(details: SaleDetails): boolean {
  return (
    details.hasTradeIn ?? TRADE_TEXT.some((key) => details[key].trim() !== "")
  );
}

// financing shows for finance and lease, or when a cash deal has finance values
export function financeShown(
  details: SaleDetails,
  dealType: DealType,
): boolean {
  return (
    dealType !== "cash" ||
    FINANCE_TEXT.some((key) => details[key].trim() !== "")
  );
}

// payments are worked out once a term is set, unless staff override them
export function financeCalculated(details: SaleDetails): boolean {
  return !details.financeOverride && Number(details.financeTermMonths) > 0;
}

// the plan for the deal as it is; null when payments are typed by hand
export function dealPlan(
  details: SaleDetails,
  taxRateBps: number,
): FinancePlan | null {
  if (!financeCalculated(details)) return null;
  const rate = parseRate(details.interestRate);
  if (rate === null) return null;
  const totals = saleTotals(saleAmounts(details, taxRateBps));
  return financePlan({
    financedCents: totals.totalBalanceDueCents,
    annualRateBps: rate,
    termMonths: Number(details.financeTermMonths),
    frequency: details.financeFrequency,
  });
}

// the details as they are saved: a removed trade-in is cleared, and a
// calculated plan fills the contract's finance boxes
export function settleDeal(
  details: SaleDetails,
  taxRateBps: number,
): SaleDetails {
  let settled = details;
  if (details.hasTradeIn === false) {
    settled = { ...settled };
    for (const key of TRADE_TEXT) settled[key] = "";
  }
  const plan = dealPlan(settled, taxRateBps);
  if (!plan) return settled;
  const totals = saleTotals(saleAmounts(settled, taxRateBps));
  return {
    ...settled,
    netAmountFinanced: contractMoney(totals.totalBalanceDueCents),
    monthlyPayments: contractMoney(plan.paymentCents),
    totalPayment: contractMoney(plan.totalCents),
    interestAmount: contractMoney(plan.interestCents),
    // fits the contract's 30-character box, like "130 bi-weekly over 60 mo"
    paymentsTerm: `${plan.count} ${FREQUENCY_LABEL[
      settled.financeFrequency
    ].toLowerCase()} over ${settled.financeTermMonths} mo`,
  };
}
