"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import { setVehicleStatus } from "@/lib/db/admin-vehicles";
import { adminGetCustomer, adminListCustomers } from "@/lib/db/customers";
import { adminListTeam } from "@/lib/db/invites";
import {
  adminCreateSale,
  adminSetDealStatus,
  adminUpdateDeal,
  adminDeleteDraft,
  adminFinalizeSale,
  adminGetParties,
  adminGetSale,
  adminGetSaleCar,
  adminSaveDraft,
} from "@/lib/db/sales";
import type { Json } from "@/lib/db/types";
import { contractMoney } from "@/lib/finance/sale";
import { buildContract } from "@/lib/sales/contract";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import {
  createDealSchema,
  dealPartsSchema,
  isId,
  type CreateDeal,
  type DealParts,
} from "@/lib/validation/deal";
import {
  newSaleDetails,
  saleSchema,
  type SaleDetails,
} from "@/lib/validation/sale";

// customers for the Create deal search; at most ten
export async function searchCustomersAction(
  search: string,
): Promise<Array<{ id: string; name: string; phone: string }>> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (typeof search !== "string" || search.trim().length < 2) return [];
  const rows = await adminListCustomers(
    await sessionClient(),
    dealer.id,
    search.slice(0, 100),
  );
  return rows
    .slice(0, 10)
    .map((row) => ({ id: row.id, name: row.name, phone: row.phone ?? "" }));
}

// Create deal (SPEC 29): checks every pick belongs to this dealer, starts an
// open deal, then opens it
export async function createDealAction(
  values: CreateDeal,
): Promise<ActionResult> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  const parsed = createDealSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const deal = parsed.data;
  const supabase = await sessionClient();
  const [customer, coCustomer, car, team] = await Promise.all([
    adminGetCustomer(supabase, dealer.id, deal.customerId),
    deal.coCustomerId
      ? adminGetCustomer(supabase, dealer.id, deal.coCustomerId)
      : null,
    adminGetSaleCar(supabase, dealer.id, deal.vehicleId),
    adminListTeam(supabase, dealer.id),
  ]);
  if (!customer) return { ok: false, error: "Pick the customer." };
  if (deal.coCustomerId && !coCustomer) {
    return { ok: false, error: "Pick the second customer again." };
  }
  // a car without a VIN cannot go on a contract
  if (!car || !car.vin || car.status === "sold") {
    return { ok: false, error: "Pick a car in stock with a VIN." };
  }
  const member = (id: string) =>
    id ? team.find((person) => person.userId === id) : undefined;
  const salesPerson = member(deal.salesPersonId);
  const manager = member(deal.managerId);
  if ((deal.salesPersonId && !salesPerson) || (deal.managerId && !manager)) {
    return { ok: false, error: "Pick the people from the list." };
  }

  const details = {
    ...newSaleDetails({
      today: deal.saleDate,
      odometerKm: car.odometerKm,
      priceText: car.priceCents === null ? "" : contractMoney(car.priceCents),
      disclosures: car.disclosures,
      salesPersonName: salesPerson?.fullName ?? "",
      salesPersonReg: salesPerson?.registrationNumber ?? "",
    }),
    managerName: manager?.fullName ?? "",
    managerReg: manager?.registrationNumber ?? "",
    deliveryDate: deal.deliveryDate,
    deliveryTime: deal.deliveryTime,
  };
  const saleId = await adminCreateSale(supabase, {
    dealerId: dealer.id,
    customerId: deal.customerId,
    coCustomerId: deal.coCustomerId || null,
    vehicleId: deal.vehicleId,
    dealType: deal.dealType,
    wholesale: deal.wholesale,
    userId,
    details,
  });
  if (!saleId) return { ok: false, error: "Could not save. Please try again." };
  redirect(`/admin/sales/${saleId}`);
}

// type, wholesale label and second buyer of an open deal
export async function saveDealPartsAction(
  saleId: string,
  values: DealParts,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isId(saleId)) return { ok: false, error: "Deal not found." };
  const parsed = dealPartsSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const supabase = await sessionClient();
  const sale = await adminGetSale(supabase, dealer.id, saleId);
  if (!sale || sale.status !== "draft") {
    return { ok: false, error: "Only an open deal can be changed." };
  }
  const co = parsed.data.coCustomerId;
  if (co) {
    if (co === sale.customerId) {
      return { ok: false, error: "The second customer must be someone else." };
    }
    if (!(await adminGetCustomer(supabase, dealer.id, co))) {
      return { ok: false, error: "Pick the second customer again." };
    }
  }
  const saved = await adminUpdateDeal(supabase, dealer.id, saleId, parsed.data);
  return saved
    ? { ok: true }
    : { ok: false, error: "Could not save. Please try again." };
}

// cancels an open deal, or opens a cancelled one again
export async function setDealStatusAction(
  saleId: string,
  to: "draft" | "cancelled",
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const failed = { ok: false, error: "Could not change the deal." } as const;
  if (!isId(saleId) || (to !== "draft" && to !== "cancelled")) return failed;
  const done = await adminSetDealStatus(
    await sessionClient(),
    dealer.id,
    saleId,
    to,
  );
  return done ? { ok: true } : failed;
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

// Finalize (SPEC 24.7): stores everything the contract shows, as it is right
// now, and locks the sale. It can also mark the car as sold.
export async function finalizeSaleAction(
  saleId: string,
  values: SaleDetails,
  markSold: boolean,
): Promise<ActionResult<{ carNotMarked: boolean }>> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  const failed = {
    ok: false,
    error: "Could not finalize. Please try again.",
  } as const;
  if (!isId(saleId)) return { ok: false, error: "Sale not found." };
  const parsed = saleSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const supabase = await sessionClient();
  const sale = await adminGetSale(supabase, dealer.id, saleId);
  if (!sale) return { ok: false, error: "Sale not found." };
  if (sale.status !== "draft") {
    return { ok: false, error: "Only an open deal can be finalized." };
  }
  const loaded = await adminGetParties(
    supabase,
    dealer,
    sale.customerId,
    sale.vehicleId,
    sale.coCustomerId,
  );
  if (!loaded) return failed;
  if (!sale.vehicleId || !loaded.parties.vehicle.vin) {
    return {
      ok: false,
      error: "This sale's car was removed or has no VIN. Start a new sale.",
    };
  }

  const snapshot = buildContract(loaded.parties, parsed.data, loaded.text);
  const done = await adminFinalizeSale(supabase, {
    dealerId: dealer.id,
    saleId,
    userId,
    details: parsed.data,
    snapshot: snapshot as unknown as Json,
  });
  if (!done) return failed;

  let carNotMarked = false;
  if (markSold === true) {
    const status = await setVehicleStatus(
      supabase,
      dealer.id,
      sale.vehicleId,
      "sold",
    );
    carNotMarked = !status.ok;
    // the public site shows the car as sold straight away
    updateTag(`dealer:${dealer.id}:vehicles`);
    updateTag(`dealer:${dealer.id}:vehicle:${sale.vehicleId}`);
  }
  return { ok: true, data: { carNotMarked } };
}
