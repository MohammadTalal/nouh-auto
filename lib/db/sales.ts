import "server-only";
import type {
  ContractParties,
  ContractPurchaser,
  ContractVehicle,
} from "@/lib/sales/contract";
import {
  resolveContractText,
  type ContractText,
} from "@/lib/sales/contract-text";
import type { SessionClient } from "@/lib/supabase/session";
import type { DealParts, DealType } from "@/lib/validation/deal";
import type { SaleDetails } from "@/lib/validation/sale";
import type { DealerPublic } from "./models";
import type { Database, Json } from "./types";

// Sales hold personal data: every query runs as the signed-in user, so the
// database's rules keep it to members of the dealer. Nothing is cached or logged.

export type SaleStatus = Database["public"]["Enums"]["sale_status"];

// one line of the Deals list
export type SaleRow = {
  id: string;
  status: SaleStatus;
  saleDate: string;
  dealType: DealType;
  wholesale: boolean;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  coBuyer: string;
  car: string;
  vin: string;
  stockNumber: string;
  odometer: string;
  approvedBy: string;
  salesPerson: string;
  createdAt: string;
  updatedAt: string;
};

export type SaleCar = ContractVehicle & {
  id: string;
  status: Database["public"]["Enums"]["vehicle_status"];
  odometerKm: number | null;
  priceCents: number | null;
  disclosures: string;
};

export type Sale = {
  id: string;
  status: SaleStatus;
  customerId: string;
  coCustomerId: string | null;
  vehicleId: string | null;
  saleDate: string;
  dealType: DealType;
  wholesale: boolean;
  notes: string;
  details: Json;
  snapshot: Json | null;
  finalizedAt: string | null;
};

const CAR_COLUMNS =
  "id, status, year, make, model, trim, exterior_color, stock_number, vin, odometer_km, price_cents, special_price_cents, call_for_price, disclosures";

type CarColumns = {
  id: string;
  status: Database["public"]["Enums"]["vehicle_status"];
  year: number;
  make: string;
  model: string;
  trim: string | null;
  exterior_color: string | null;
  stock_number: string;
  vin: string | null;
  odometer_km: number | null;
  price_cents: number | null;
  special_price_cents: number | null;
  call_for_price: boolean;
  disclosures: string | null;
};

const toCar = (row: CarColumns): SaleCar => ({
  id: row.id,
  status: row.status,
  year: String(row.year),
  make: row.make,
  model: row.model,
  trim: row.trim ?? "",
  colour: row.exterior_color ?? "",
  stockNumber: row.stock_number,
  vin: row.vin ?? "",
  odometerKm: row.odometer_km,
  priceCents: row.call_for_price
    ? null
    : (row.special_price_cents ?? row.price_cents),
  disclosures: row.disclosures ?? "",
});

// the dealer's cars that can go on a contract: only those with a VIN; unsold first
export async function adminListSaleCars(
  supabase: SessionClient,
  dealerId: string,
): Promise<SaleCar[]> {
  const { data } = await supabase
    .from("vehicles")
    .select(CAR_COLUMNS)
    .eq("dealer_id", dealerId)
    .not("vin", "is", null)
    .neq("vin", "")
    .order("created_at", { ascending: false })
    .limit(500);
  const cars = (data ?? []).map(toCar);
  return [
    ...cars.filter((car) => car.status !== "sold"),
    ...cars.filter((car) => car.status === "sold"),
  ];
}

export async function adminGetSaleCar(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
): Promise<SaleCar | null> {
  const { data } = await supabase
    .from("vehicles")
    .select(CAR_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .maybeSingle();
  return data ? toCar(data) : null;
}

// the purchaser as the contract prints them; also finds a deleted customer
export async function adminGetPurchaser(
  supabase: SessionClient,
  dealerId: string,
  customerId: string,
): Promise<ContractPurchaser | null> {
  const { data } = await supabase
    .from("customers")
    .select(
      "first_name, middle_name, last_name, address_line, city, province, postal_code, phone, email, licence_number, licence_expiry",
    )
    .eq("dealer_id", dealerId)
    .eq("id", customerId)
    .maybeSingle();
  if (!data) return null;
  return {
    name: [data.first_name, data.middle_name, data.last_name]
      .filter(Boolean)
      .join(" "),
    addressLine: data.address_line ?? "",
    city: data.city ?? "",
    province: data.province ?? "",
    postalCode: data.postal_code ?? "",
    phone: data.phone ?? "",
    email: data.email ?? "",
    licenceNumber: data.licence_number ?? "",
    licenceExpiry: data.licence_expiry ?? "",
  };
}

// the header values that are not part of the public dealer
export async function adminGetContractSettings(
  supabase: SessionClient,
  dealerId: string,
): Promise<{
  fax: string;
  taxId: string;
  registrationNumber: string;
  contractText: Json | null;
}> {
  const { data } = await supabase
    .from("dealers")
    .select("fax, tax_id, dealer_registration_number, contract_text")
    .eq("id", dealerId)
    .maybeSingle();
  return {
    fax: data?.fax ?? "",
    taxId: data?.tax_id ?? "",
    registrationNumber: data?.dealer_registration_number ?? "",
    contractText: data?.contract_text ?? null,
  };
}

const NO_CAR: ContractVehicle = {
  year: "",
  make: "",
  model: "",
  trim: "",
  colour: "",
  stockNumber: "",
  vin: "",
};

// the dealer, purchaser, car and contract wording of one sale, as they are right now
export async function adminGetParties(
  supabase: SessionClient,
  dealer: DealerPublic,
  customerId: string,
  vehicleId: string | null,
  coCustomerId: string | null = null,
): Promise<{ parties: ContractParties; text: ContractText } | null> {
  const [purchaser, coPurchaser, car, settings] = await Promise.all([
    adminGetPurchaser(supabase, dealer.id, customerId),
    coCustomerId ? adminGetPurchaser(supabase, dealer.id, coCustomerId) : null,
    vehicleId ? adminGetSaleCar(supabase, dealer.id, vehicleId) : null,
    adminGetContractSettings(supabase, dealer.id),
  ]);
  if (!purchaser) return null;
  const { year, make, model, trim, colour, stockNumber, vin } = car ?? NO_CAR;
  const parties: ContractParties = {
    dealer: {
      name: dealer.name,
      logoUrl: dealer.logoUrl,
      addressLine: dealer.addressLine ?? "",
      city: dealer.city ?? "",
      province: dealer.province ?? "",
      postalCode: dealer.postalCode ?? "",
      phone: dealer.phone ?? "",
      fax: settings.fax,
      taxId: settings.taxId,
      registrationNumber: settings.registrationNumber,
    },
    purchaser,
    coPurchaser,
    vehicle: { year, make, model, trim, colour, stockNumber, vin },
    taxRateBps: dealer.taxRateBps,
  };
  return { parties, text: resolveContractText(settings.contractText) };
}

// starts a draft; returns its id, or null when it could not be saved
export async function adminCreateSale(
  supabase: SessionClient,
  input: {
    dealerId: string;
    customerId: string;
    coCustomerId: string | null;
    vehicleId: string;
    dealType: DealType;
    wholesale: boolean;
    userId: string;
    details: SaleDetails;
  },
): Promise<string | null> {
  const { data } = await supabase
    .from("sales")
    .insert({
      dealer_id: input.dealerId,
      customer_id: input.customerId,
      co_customer_id: input.coCustomerId,
      vehicle_id: input.vehicleId,
      deal_type: input.dealType,
      wholesale: input.wholesale,
      created_by: input.userId,
      sale_date: input.details.saleDate,
      details: input.details,
    })
    .select("id")
    .single();
  return data?.id ?? null;
}

const toDealType = (value: string): DealType =>
  value === "finance" || value === "lease" ? value : "cash";

export async function adminGetSale(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
): Promise<Sale | null> {
  const { data } = await supabase
    .from("sales")
    .select(
      "id, status, customer_id, co_customer_id, vehicle_id, sale_date, deal_type, wholesale, notes, details, snapshot, finalized_at",
    )
    .eq("dealer_id", dealerId)
    .eq("id", saleId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    status: data.status,
    customerId: data.customer_id,
    coCustomerId: data.co_customer_id,
    vehicleId: data.vehicle_id,
    saleDate: data.sale_date,
    dealType: toDealType(data.deal_type),
    wholesale: data.wholesale,
    notes: data.notes,
    details: data.details,
    snapshot: data.snapshot,
    finalizedAt: data.finalized_at,
  };
}

// saves an open deal; a final one is never changed (the database refuses it too)
export async function adminSaveDraft(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
  details: SaleDetails,
  parts: DealParts,
): Promise<boolean> {
  const { data } = await supabase
    .from("sales")
    .update({
      sale_date: details.saleDate,
      details,
      deal_type: parts.dealType,
      wholesale: parts.wholesale,
      co_customer_id: parts.coCustomerId || null,
    })
    .eq("dealer_id", dealerId)
    .eq("id", saleId)
    .eq("status", "draft")
    .select("id");
  return (data ?? []).length === 1;
}

// makes a draft final, with everything the printed contract needs
export async function adminFinalizeSale(
  supabase: SessionClient,
  input: {
    dealerId: string;
    saleId: string;
    userId: string;
    details: SaleDetails;
    snapshot: Json;
  },
): Promise<boolean> {
  const { data } = await supabase
    .from("sales")
    .update({
      status: "final",
      sale_date: input.details.saleDate,
      details: input.details,
      snapshot: input.snapshot,
      finalized_at: new Date().toISOString(),
      finalized_by: input.userId,
    })
    .eq("dealer_id", input.dealerId)
    .eq("id", input.saleId)
    .eq("status", "draft")
    .select("id");
  return (data ?? []).length === 1;
}

export async function adminDeleteDraft(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("sales")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", saleId)
    .eq("status", "draft")
    .select("id");
  return (data ?? []).length === 1;
}

// staff notes; the only change a delivered deal still takes
export async function adminSaveDealNotes(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
  notes: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("sales")
    .update({ notes })
    .eq("dealer_id", dealerId)
    .eq("id", saleId)
    .select("id");
  return (data ?? []).length === 1;
}

// cancels an open deal, or opens a cancelled one again; Delivered stays as is
export async function adminSetDealStatus(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
  to: "draft" | "cancelled",
): Promise<boolean> {
  const { data } = await supabase
    .from("sales")
    .update({ status: to })
    .eq("dealer_id", dealerId)
    .eq("id", saleId)
    .eq("status", to === "draft" ? "cancelled" : "draft")
    .select("id");
  return (data ?? []).length === 1;
}

type Names = {
  name?: unknown;
  year?: unknown;
  make?: unknown;
  model?: unknown;
  vin?: unknown;
  stockNumber?: unknown;
  phone?: unknown;
  email?: unknown;
};

const part = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

// a final sale shows the names it was signed with, whatever changed since
function snapshotNames(snapshot: Json | null) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return null;
  }
  const purchaser = (snapshot.purchaser ?? {}) as Names;
  const coPurchaser = (snapshot.coPurchaser ?? {}) as Names;
  const vehicle = (snapshot.vehicle ?? {}) as Names;
  return {
    name: part(purchaser.name),
    phone: part(purchaser.phone),
    email: part(purchaser.email),
    coBuyer: part(coPurchaser.name),
    car: [vehicle.year, vehicle.make, vehicle.model]
      .map(part)
      .filter(Boolean)
      .join(" "),
    vin: part(vehicle.vin),
    stockNumber: part(vehicle.stockNumber),
  };
}

// a saved name as first and last; the last word is the last name
function splitName(name: string) {
  const words = name.trim().split(/\s+/);
  const lastName = words.length > 1 ? (words.pop() ?? "") : "";
  return { firstName: words.join(" "), lastName };
}

const detail = (details: Json, key: string) =>
  details && typeof details === "object" && !Array.isArray(details)
    ? part(details[key])
    : "";

// every word must appear in one of the deal's names, numbers or car
function matches(row: SaleRow, words: string[]) {
  const text = [
    row.firstName,
    row.lastName,
    row.coBuyer,
    row.phone,
    row.email,
    row.vin,
    row.stockNumber,
    row.car,
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

// every deal of the dealer, or of one customer (as buyer or second buyer);
// newest first
export async function adminListSales(
  supabase: SessionClient,
  dealerId: string,
  options: { customerId?: string; search?: string } = {},
): Promise<SaleRow[]> {
  let query = supabase
    .from("sales")
    .select(
      "id, status, sale_date, deal_type, wholesale, details, snapshot, created_at, updated_at, buyer:customers!sales_customer_id_dealer_id_fkey(first_name, last_name, phone, email), co:customers!sales_co_customer_id_dealer_id_fkey(first_name, last_name), vehicles(year, make, model, vin, stock_number)",
    )
    .eq("dealer_id", dealerId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (options.customerId) {
    query = query.or(
      `customer_id.eq.${options.customerId},co_customer_id.eq.${options.customerId}`,
    );
  }
  const { data } = await query;
  const rows = (data ?? []).map((row): SaleRow => {
    const saved = row.status === "final" ? snapshotNames(row.snapshot) : null;
    const live = {
      firstName: row.buyer?.first_name ?? "",
      lastName: row.buyer?.last_name ?? "",
    };
    const odometer = detail(row.details, "odometer");
    return {
      id: row.id,
      status: row.status,
      saleDate: row.sale_date,
      dealType: toDealType(row.deal_type),
      wholesale: row.wholesale,
      ...(saved?.name ? splitName(saved.name) : live),
      phone: saved ? saved.phone : (row.buyer?.phone ?? ""),
      email: saved ? saved.email : (row.buyer?.email ?? ""),
      coBuyer:
        saved?.coBuyer ||
        (row.co ? `${row.co.first_name} ${row.co.last_name}` : ""),
      car:
        saved?.car ||
        (row.vehicles
          ? `${row.vehicles.year} ${row.vehicles.make} ${row.vehicles.model}`
          : "Car removed"),
      vin: saved?.vin || (row.vehicles?.vin ?? ""),
      stockNumber: saved?.stockNumber || (row.vehicles?.stock_number ?? ""),
      odometer: odometer
        ? `${odometer} ${detail(row.details, "odometerUnit") || "km"}`
        : "",
      approvedBy: detail(row.details, "managerName"),
      salesPerson: detail(row.details, "salesPersonName"),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });
  const words = (options.search ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
  return words.length ? rows.filter((row) => matches(row, words)) : rows;
}
