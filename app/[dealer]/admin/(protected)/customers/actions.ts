"use server";

import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminCreateCustomer,
  adminDeleteCustomer,
  adminGetCustomer,
  adminSetLicencePhoto,
  adminUpdateCustomer,
} from "@/lib/db/customers";
import { isLicencePhotoPath } from "@/lib/storage/paths";
import { removeDocuments } from "@/lib/storage/server";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { customerSchema, type CustomerInput } from "@/lib/validation/customer";

const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);

// adds a customer (no id) or saves changes to one; nothing here is cached or logged
export async function saveCustomerAction(
  customerId: string | null,
  values: CustomerInput,
): Promise<ActionResult<{ id: string }>> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const supabase = await sessionClient();
  if (customerId === null) {
    const id = await adminCreateCustomer(supabase, dealer.id, parsed.data);
    return id
      ? { ok: true, data: { id } }
      : { ok: false, error: "Could not save. Please try again." };
  }
  if (!isId(customerId)) return { ok: false, error: "Customer not found." };
  const saved = await adminUpdateCustomer(
    supabase,
    dealer.id,
    customerId,
    parsed.data,
  );
  return saved
    ? { ok: true, data: { id: customerId } }
    : { ok: false, error: "Could not save. Please try again." };
}

// records the licence photo the browser just uploaded, and deletes the one before it
export async function saveLicencePhotoAction(
  customerId: string,
  path: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const failed = { ok: false, error: "Could not save the photo." } as const;
  if (!isId(customerId) || typeof path !== "string") return failed;
  if (!isLicencePhotoPath(path, dealer.id, customerId)) return failed;

  const supabase = await sessionClient();
  const customer = await adminGetCustomer(supabase, dealer.id, customerId);
  if (!customer) return failed;
  const saved = await adminSetLicencePhoto(
    supabase,
    dealer.id,
    customerId,
    path,
  );
  if (!saved) return failed;
  if (customer.licencePhotoPath && customer.licencePhotoPath !== path) {
    await removeDocuments(supabase, [customer.licencePhotoPath]);
  }
  return { ok: true };
}

// deletes the licence photo for good
export async function deleteLicencePhotoAction(
  customerId: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const failed = { ok: false, error: "Could not delete the photo." } as const;
  if (!isId(customerId)) return failed;
  const supabase = await sessionClient();
  const customer = await adminGetCustomer(supabase, dealer.id, customerId);
  if (!customer) return failed;
  if (!customer.licencePhotoPath) return { ok: true };
  await removeDocuments(supabase, [customer.licencePhotoPath]);
  const saved = await adminSetLicencePhoto(
    supabase,
    dealer.id,
    customerId,
    null,
  );
  return saved ? { ok: true } : failed;
}

// soft delete: the customer leaves the list; final contracts are kept (SPEC 24.4)
export async function deleteCustomerAction(
  customerId: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const failed = {
    ok: false,
    error: "Could not delete this customer.",
  } as const;
  if (!isId(customerId)) return failed;
  const supabase = await sessionClient();
  const customer = await adminGetCustomer(supabase, dealer.id, customerId);
  if (!customer) return failed;
  if (customer.licencePhotoPath) {
    await removeDocuments(supabase, [customer.licencePhotoPath]);
  }
  const deleted = await adminDeleteCustomer(supabase, dealer.id, customerId);
  return deleted ? { ok: true } : failed;
}
