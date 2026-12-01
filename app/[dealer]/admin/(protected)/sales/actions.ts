"use server";

import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { adminGetCustomer } from "@/lib/db/customers";
import { adminGetMyProfile } from "@/lib/db/members";
import {
  adminCreateSale,
  adminDeleteDraft,
  adminGetSaleCar,
  adminSaveDraft,
} from "@/lib/db/sales";
import { contractMoney } from "@/lib/finance/sale";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import {
  newSaleDetails,
  saleSchema,
  type SaleDetails,
} from "@/lib/validation/sale";

const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);

// starts a draft sale of one car to one customer, then opens its form
export async function startSaleAction(
  customerId: string,
  vehicleId: string,
): Promise<void> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  if (!isId(customerId) || !isId(vehicleId)) redirect("/admin/customers");
  const supabase = await sessionClient();
  const [customer, car, me] = await Promise.all([
    adminGetCustomer(supabase, dealer.id, customerId),
    adminGetSaleCar(supabase, dealer.id, vehicleId),
    adminGetMyProfile(supabase, dealer.id, userId),
  ]);
  // a car without a VIN cannot go on a contract
  if (!customer || !car || !car.vin) redirect("/admin/customers");

  const saleId = await adminCreateSale(supabase, {
    dealerId: dealer.id,
    customerId,
    vehicleId,
    userId,
    details: newSaleDetails({
      today: todayIn(dealer.timezone),
      odometerKm: car.odometerKm,
      priceText: car.priceCents === null ? "" : contractMoney(car.priceCents),
      disclosures: car.disclosures,
      salesPersonName: me.fullName ?? "",
      salesPersonReg: me.registrationNumber ?? "",
    }),
  });
  redirect(
    saleId
      ? `/admin/sales/${saleId}`
      : `/admin/customers/${customerId}?sale=failed`,
  );
}

// saves a draft; a final sale cannot be changed
export async function saveSaleAction(
  saleId: string,
  values: SaleDetails,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isId(saleId)) return { ok: false, error: "Sale not found." };
  const parsed = saleSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const saved = await adminSaveDraft(
    await sessionClient(),
    dealer.id,
    saleId,
    parsed.data,
  );
  return saved
    ? { ok: true }
    : { ok: false, error: "Could not save. Please try again." };
}

// deletes a draft for good; a final sale is kept
export async function deleteSaleAction(saleId: string): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const failed = { ok: false, error: "Could not delete this draft." } as const;
  if (!isId(saleId)) return failed;
  const deleted = await adminDeleteDraft(
    await sessionClient(),
    dealer.id,
    saleId,
  );
  return deleted ? { ok: true } : failed;
}
