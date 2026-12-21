import { z } from "zod";
import {
  MAX_EXTRA_LINES,
  parseMoney,
  type SaleAmounts,
} from "@/lib/finance/sale";
import { FREQUENCIES } from "@/lib/finance/deal";

const text = (max: number) => z.string().trim().max(max, "This is too long.");
const money = z
  .string()
  .trim()
  .max(20, "This is too long.")
  .refine((value) => parseMoney(value) !== null, {
    message: "Enter an amount like 6,000.00.",
  });
const date = z.union([z.literal(""), z.iso.date("Enter a valid date.")]);
const unit = z.enum(["km", "mi"]);

// One schema for the whole sale form, used in the browser and again on the
// server (SPEC 24.5). Amounts stay as typed text; saleAmounts() reads them.
export const saleSchema = z.object({
  saleDate: z.iso.date("Enter the date of the sale."),
  purchaserFax: text(30),

  insuranceCompany: text(100),
  insurancePolicy: text(60),
  insuranceExpiry: date,
  insuranceAgent: text(100),
  insuranceAgentPhone: text(30),

  odometer: z
    .string()
    .trim()
    .regex(/^[\d,]{0,9}$/, "Enter the distance as a number."),
  odometerUnit: unit,
  // the three odometer statements of the contract, in its order
  odometerHigher: z.boolean(),
  odometerUnknown: z.boolean(),
  odometerHigherYes: z.boolean(),
  deliveryDate: date,
  // HH:MM from the time input; older drafts have none
  deliveryTime: z
    .union([
      z.literal(""),
      z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time."),
    ])
    .default(""),

  // unset on drafts made before the switch: then any trade-in value shows it
  hasTradeIn: z.boolean().optional(),
  tradeYear: text(4),
  tradeMake: text(40),
  tradeModel: text(40),
  tradeTrim: text(40),
  tradeColour: text(40),
  tradeVin: text(17),
  tradeDistance: text(12),
  tradeUnit: unit,
  tradeOwingTo: text(100),
  tradeLien: money,

  warrantyCompany: text(100),
  warrantyPeriod: text(60),
  warrantyExtended: text(300),
  warrantyDealer: text(300),

  monthlyPayments: money,
  interestRate: text(10),
  paymentStartDate: date,
  totalPayment: money,
  paymentsTerm: text(30),
  lender: text(100),
  incentive: z.boolean(),
  // the payment calculator (SPEC 29); older drafts have none of these
  financeTermMonths: z
    .string()
    .trim()
    .regex(/^[0-9]{0,3}$/, "Enter the term in months, like 60.")
    .default(""),
  financeFrequency: z.enum(FREQUENCIES).default("monthly"),
  rateType: z.enum(["fixed", "variable"]).default("fixed"),
  financeOverride: z.boolean().default(false),
  interestAmount: money.default(""),

  comments: text(600),

  salesPersonName: text(100),
  salesPersonReg: text(40),
  managerName: text(100),
  managerReg: text(40),

  sellingPrice: money,
  extendedWarranty: money,
  extraLines: z
    .array(z.object({ label: text(40), amount: money }))
    .length(MAX_EXTRA_LINES),
  tradeInAllowance: money,
  licenceFee: money,
  gasoline: money,
  payoutLien: money,
  deposit: money,
  insurance: money,
  lienRegistrationFee: money,
  // typed by staff when they want them printed; empty prints a blank line
  netAmountFinanced: money.default(""),
  costOfBorrowing: text(10).default(""),

  asIs: z.boolean(),
});

export type SaleDetails = z.infer<typeof saleSchema>;

// what a new sale starts with (SPEC 24.5)
export function newSaleDetails(start: {
  today: string;
  odometerKm: number | null;
  priceText: string;
  disclosures: string;
  salesPersonName: string;
  salesPersonReg: string;
}): SaleDetails {
  return {
    saleDate: start.today,
    purchaserFax: "",
    insuranceCompany: "",
    insurancePolicy: "",
    insuranceExpiry: "",
    insuranceAgent: "",
    insuranceAgentPhone: "",
    odometer: start.odometerKm === null ? "" : String(start.odometerKm),
    odometerUnit: "km",
    odometerHigher: false,
    odometerUnknown: false,
    odometerHigherYes: false,
    deliveryDate: "",
    deliveryTime: "",
    hasTradeIn: false,
    tradeYear: "",
    tradeMake: "",
    tradeModel: "",
    tradeTrim: "",
    tradeColour: "",
    tradeVin: "",
    tradeDistance: "",
    tradeUnit: "km",
    tradeOwingTo: "",
    tradeLien: "",
    warrantyCompany: "",
    warrantyPeriod: "",
    warrantyExtended: "",
    warrantyDealer: "",
    monthlyPayments: "",
    interestRate: "",
    paymentStartDate: "",
    totalPayment: "",
    paymentsTerm: "",
    lender: "",
    incentive: false,
    financeTermMonths: "",
    financeFrequency: "monthly",
    rateType: "fixed",
    financeOverride: false,
    interestAmount: "",
    comments: start.disclosures.slice(0, 600),
    salesPersonName: start.salesPersonName,
    salesPersonReg: start.salesPersonReg,
    managerName: "",
    managerReg: "",
    sellingPrice: start.priceText,
    extendedWarranty: "",
    extraLines: Array.from({ length: MAX_EXTRA_LINES }, () => ({
      label: "",
      amount: "",
    })),
    tradeInAllowance: "",
    licenceFee: "",
    gasoline: "",
    payoutLien: "",
    deposit: "",
    insurance: "",
    lienRegistrationFee: "",
    netAmountFinanced: "",
    costOfBorrowing: "",
    asIs: false,
  };
}

const cents = (value: string) => parseMoney(value) ?? 0;

// the typed amounts as integer cents, for the money function
export function saleAmounts(
  details: SaleDetails,
  taxRateBps: number,
): SaleAmounts {
  return {
    sellingPriceCents: cents(details.sellingPrice),
    extendedWarrantyCents: cents(details.extendedWarranty),
    extraLines: details.extraLines.map((line) => ({
      label: line.label,
      amountCents: cents(line.amount),
    })),
    tradeInAllowanceCents: cents(details.tradeInAllowance),
    licenceFeeCents: cents(details.licenceFee),
    gasolineCents: cents(details.gasoline),
    payoutLienCents: cents(details.payoutLien),
    depositCents: cents(details.deposit),
    insuranceCents: cents(details.insurance),
    lienRegistrationFeeCents: cents(details.lienRegistrationFee),
    taxRateBps,
  };
}
