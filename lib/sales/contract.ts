// Everything one printed sales contract shows (SPEC 24.7, 24.8). Pure.
// A draft builds this from live data; Finalize stores it as the sale's snapshot.
import { saleTotals, type SaleTotals } from "@/lib/finance/sale";
import { saleAmounts, type SaleDetails } from "@/lib/validation/sale";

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
  vehicle: ContractVehicle;
  taxRateBps: number;
};

export type ContractData = ContractParties & {
  details: SaleDetails;
  totals: SaleTotals;
};

export function buildContract(
  parties: ContractParties,
  details: SaleDetails,
): ContractData {
  return {
    ...parties,
    details,
    totals: saleTotals(saleAmounts(details, parties.taxRateBps)),
  };
}

// "2019 Honda Civic LX"
export const vehicleTitle = (vehicle: ContractVehicle) =>
  [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");
