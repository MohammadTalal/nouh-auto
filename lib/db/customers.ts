import "server-only";
import type { SessionClient } from "@/lib/supabase/session";
import type { CustomerInput } from "@/lib/validation/customer";

// Personal data: every query here runs as the signed-in user, so the database's
// rules keep it to members of the dealer. Nothing here is cached or logged.

export type Customer = CustomerInput & {
  id: string;
  licencePhotoPath: string | null;
  createdAt: string;
};

export type CustomerRow = {
  id: string;
  name: string;
  phone: string | null;
  city: string | null;
  createdAt: string;
};

const COLUMNS =
  "id, first_name, middle_name, last_name, address_line, city, province, postal_code, phone, email, licence_number, licence_expiry, licence_photo_path, created_at";

const blank = (value: string) => (value === "" ? null : value);

const toRow = (input: CustomerInput) => ({
  first_name: input.firstName,
  middle_name: blank(input.middleName),
  last_name: input.lastName,
  address_line: blank(input.addressLine),
  city: blank(input.city),
  province: blank(input.province),
  postal_code: blank(input.postalCode),
  phone: blank(input.phone),
  email: blank(input.email),
  licence_number: blank(input.licenceNumber),
  licence_expiry: blank(input.licenceExpiry),
});

// the words of a search, with everything that could change the query taken out
export function searchWords(search: string): string[] {
  return search
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}@.'-]/gu, ""))
    .filter(Boolean)
    .slice(0, 5);
}

const SEARCHED = [
  "first_name",
  "last_name",
  "phone",
  "email",
  "licence_number",
];

// customers that were not deleted, newest first; every search word must match
export async function adminListCustomers(
  supabase: SessionClient,
  dealerId: string,
  search: string,
): Promise<CustomerRow[]> {
  let query = supabase
    .from("customers")
    .select("id, first_name, last_name, phone, city, created_at")
    .eq("dealer_id", dealerId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  for (const word of searchWords(search)) {
    query = query.or(
      SEARCHED.map((column) => `${column}.ilike."%${word}%"`).join(","),
    );
  }
  const { data } = await query;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: `${row.first_name} ${row.last_name}`,
    phone: row.phone,
    city: row.city,
    createdAt: row.created_at,
  }));
}

// one customer of this dealer; null when missing or deleted
export async function adminGetCustomer(
  supabase: SessionClient,
  dealerId: string,
  customerId: string,
): Promise<Customer | null> {
  const { data } = await supabase
    .from("customers")
    .select(COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("id", customerId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    firstName: data.first_name,
    middleName: data.middle_name ?? "",
    lastName: data.last_name,
    addressLine: data.address_line ?? "",
    city: data.city ?? "",
    province: data.province ?? "",
    postalCode: data.postal_code ?? "",
    phone: data.phone ?? "",
    email: data.email ?? "",
    licenceNumber: data.licence_number ?? "",
    licenceExpiry: data.licence_expiry ?? "",
    licencePhotoPath: data.licence_photo_path,
    createdAt: data.created_at,
  };
}

// returns the new customer's id, or null when it could not be saved
export async function adminCreateCustomer(
  supabase: SessionClient,
  dealerId: string,
  input: CustomerInput,
): Promise<string | null> {
  const { data } = await supabase
    .from("customers")
    .insert({ dealer_id: dealerId, ...toRow(input) })
    .select("id")
    .single();
  return data?.id ?? null;
}

export async function adminUpdateCustomer(
  supabase: SessionClient,
  dealerId: string,
  customerId: string,
  input: CustomerInput,
): Promise<boolean> {
  const { data } = await supabase
    .from("customers")
    .update(toRow(input))
    .eq("dealer_id", dealerId)
    .eq("id", customerId)
    .is("deleted_at", null)
    .select("id");
  return (data ?? []).length === 1;
}

export async function adminSetLicencePhoto(
  supabase: SessionClient,
  dealerId: string,
  customerId: string,
  path: string | null,
): Promise<boolean> {
  const { data } = await supabase
    .from("customers")
    .update({ licence_photo_path: path })
    .eq("dealer_id", dealerId)
    .eq("id", customerId)
    .select("id");
  return (data ?? []).length === 1;
}

// Soft delete (SPEC 24.4): the row stays for the final contracts, the draft
// sales go for good. The caller deletes the licence photo file.
export async function adminDeleteCustomer(
  supabase: SessionClient,
  dealerId: string,
  customerId: string,
): Promise<boolean> {
  await supabase
    .from("sales")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("customer_id", customerId)
    .eq("status", "draft");
  const { data } = await supabase
    .from("customers")
    .update({
      deleted_at: new Date().toISOString(),
      licence_photo_path: null,
    })
    .eq("dealer_id", dealerId)
    .eq("id", customerId)
    .is("deleted_at", null)
    .select("id");
  return (data ?? []).length === 1;
}

// every customer of the dealer for the deal pickers, by name
export async function adminListCustomerChoices(
  supabase: SessionClient,
  dealerId: string,
): Promise<Array<{ id: string; name: string; phone: string }>> {
  const { data } = await supabase
    .from("customers")
    .select("id, first_name, last_name, phone")
    .eq("dealer_id", dealerId)
    .is("deleted_at", null)
    .order("first_name")
    .order("last_name")
    .limit(2000);
  return (data ?? []).map((row) => ({
    id: row.id,
    name: `${row.first_name} ${row.last_name}`,
    phone: row.phone ?? "",
  }));
}
