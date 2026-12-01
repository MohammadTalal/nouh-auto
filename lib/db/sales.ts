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
import type { SaleDetails } from "@/lib/validation/sale";
import type { DealerPublic } from "./models";
import type { Database, Json } from "./types";

// Sales hold personal data: every query runs as the signed-in user, so the
// database's rules keep it to members of the dealer. Nothing is cached or logged.

export type SaleStatus = Database["public"]["Enums"]["sale_status"];

export type SaleRow = {
  id: string;
  status: SaleStatus;
  saleDate: string;
  customerName: string;
  car: string;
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
  vehicleId: string | null;
  saleDate: string;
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
): Promise<{ parties: ContractParties; text: ContractText } | null> {
  const [purchaser, car, settings] = await Promise.all([
    adminGetPurchaser(supabase, dealer.id, customerId),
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
    vehicleId: string;
    userId: string;
    details: SaleDetails;
  },
): Promise<string | null> {
  const { data } = await supabase
    .from("sales")
    .insert({
      dealer_id: input.dealerId,
      customer_id: input.customerId,
      vehicle_id: input.vehicleId,
      created_by: input.userId,
      sale_date: input.details.saleDate,
      details: input.details,
    })
    .select("id")
    .single();
  return data?.id ?? null;
}

export async function adminGetSale(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
): Promise<Sale | null> {
  const { data } = await supabase
    .from("sales")
    .select(
      "id, status, customer_id, vehicle_id, sale_date, details, snapshot, finalized_at",
    )
    .eq("dealer_id", dealerId)
    .eq("id", saleId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    status: data.status,
    customerId: data.customer_id,
    vehicleId: data.vehicle_id,
    saleDate: data.sale_date,
    details: data.details,
    snapshot: data.snapshot,
    finalizedAt: data.finalized_at,
  };
}

// saves a draft; a final sale is never changed (the database refuses it too)
export async function adminSaveDraft(
  supabase: SessionClient,
  dealerId: string,
  saleId: string,
  details: SaleDetails,
): Promise<boolean> {
  const { data } = await supabase
    .from("sales")
    .update({ sale_date: details.saleDate, details })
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

type Names = {
  name?: unknown;
  year?: unknown;
  make?: unknown;
  model?: unknown;
};

const part = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

// a final sale shows the names it was signed with, whatever changed since
function snapshotNames(snapshot: Json | null) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return null;
  }
  const purchaser = (snapshot.purchaser ?? {}) as Names;
  const vehicle = (snapshot.vehicle ?? {}) as Names;
  return {
    customerName: part(purchaser.name),
    car: [vehicle.year, vehicle.make, vehicle.model]
      .map(part)
      .filter(Boolean)
      .join(" "),
  };
}

// every sale of the dealer, or of one customer; newest first
export async function adminListSales(
  supabase: SessionClient,
  dealerId: string,
  customerId?: string,
): Promise<SaleRow[]> {
  let query = supabase
    .from("sales")
    .select(
      "id, status, sale_date, snapshot, customers(first_name, last_name), vehicles(year, make, model)",
    )
    .eq("dealer_id", dealerId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (customerId) query = query.eq("customer_id", customerId);
  const { data } = await query;
  return (data ?? []).map((row) => {
    const saved = row.status === "final" ? snapshotNames(row.snapshot) : null;
    return {
      id: row.id,
      status: row.status,
      saleDate: row.sale_date,
      customerName:
        saved?.customerName ||
        (row.customers
          ? `${row.customers.first_name} ${row.customers.last_name}`
          : ""),
      car:
        saved?.car ||
        (row.vehicles
          ? `${row.vehicles.year} ${row.vehicles.make} ${row.vehicles.model}`
          : "Car removed"),
    };
  });
}
