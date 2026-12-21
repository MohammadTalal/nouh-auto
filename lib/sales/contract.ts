// Everything one printed sales contract shows (SPEC 24.7, 24.8). Pure.
// A draft builds this from live data; Finalize stores it as the sale's snapshot.
import { z } from "zod";
import { contractTextSchema, type ContractText } from "./contract-text";
import { saleTotals, type SaleTotals } from "@/lib/finance/sale";
import {
  saleAmounts,
  saleSchema,
  type SaleDetails,
} from "@/lib/validation/sale";

export type ContractDealer = {
  name: string;
  logoUrl: string | null;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  fax: string;
  taxId: string;
  registrationNumber: string;
};

export type ContractPurchaser = {
  name: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  email: string;
  licenceNumber: string;
  licenceExpiry: string;
};

export type ContractVehicle = {
  year: string;
  make: string;
  model: string;
  trim: string;
  colour: string;
  stockNumber: string;
  vin: string;
};

export type ContractParties = {
  dealer: ContractDealer;
  purchaser: ContractPurchaser;
  // the second buyer of the deal, printed under the first
  coPurchaser: ContractPurchaser | null;
  vehicle: ContractVehicle;
  taxRateBps: number;
};

export type ContractData = ContractParties & {
  details: SaleDetails;
  totals: SaleTotals;
  // the fixed paragraphs, as they were worded for this contract
  text: ContractText;
};

export function buildContract(
  parties: ContractParties,
  details: SaleDetails,
  text: ContractText,
): ContractData {
  return {
    ...parties,
    details,
    totals: saleTotals(saleAmounts(details, parties.taxRateBps)),
    text,
  };
}

const words = z.string();
const cents = z.number().int();

const purchaserSchema = z.object({
  name: words,
  addressLine: words,
  city: words,
  province: words,
  postalCode: words,
  phone: words,
  email: words,
  licenceNumber: words,
  licenceExpiry: words,
});

// a final sale's stored snapshot: read back exactly as it was written
const snapshotSchema = z.object({
  dealer: z.object({
    name: words,
    logoUrl: words.nullable(),
    addressLine: words,
    city: words,
    province: words,
    postalCode: words,
    phone: words,
    fax: words,
    taxId: words,
    registrationNumber: words,
  }),
  purchaser: purchaserSchema,
  // older snapshots have no second buyer
  coPurchaser: purchaserSchema.nullable().default(null),
  vehicle: z.object({
    year: words,
    make: words,
    model: words,
    trim: words,
    colour: words,
    stockNumber: words,
    vin: words,
  }),
  taxRateBps: cents,
  details: saleSchema,
  totals: z.object({
    subTotal1Cents: cents,
    netDifferenceCents: cents,
    taxCents: cents,
    subTotal2Cents: cents,
    insuranceTaxCents: cents,
    totalBalanceDueCents: cents,
  }),
  text: contractTextSchema,
});

// null when the stored value is not a contract
export function readSnapshot(snapshot: unknown): ContractData | null {
  return snapshotSchema.safeParse(snapshot).data ?? null;
}

// "2019 Honda Civic LX"
export const vehicleTitle = (vehicle: ContractVehicle) =>
  [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");
