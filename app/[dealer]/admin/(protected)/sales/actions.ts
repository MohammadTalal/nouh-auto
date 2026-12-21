"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import { setVehicleStatus } from "@/lib/db/admin-vehicles";
import { adminGetCustomer } from "@/lib/db/customers";
import { adminListTeam } from "@/lib/db/invites";
import {
  adminCreateSale,
  adminSaveDealNotes,
  adminSetDealStatus,
  adminDeleteDraft,
  adminFinalizeSale,
  adminGetParties,
  adminGetSale,
  adminGetSaleCar,
  adminSaveDraft,
} from "@/lib/db/sales";
import type { Json } from "@/lib/db/types";
import { buildContract } from "@/lib/sales/contract";
import { settleDeal } from "@/lib/sales/deal-plan";
import type { SessionClient } from "@/lib/supabase/session";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import {
  createDealSchema,
  dealNotesSchema,
  dealPartsSchema,
  isId,
  type CreateDeal,
  type DealParts,
} from "@/lib/validation/deal";
import { saleSchema, type SaleDetails } from "@/lib/validation/sale";

// a second buyer must be another customer of this dealer
async function coCustomerProblem(
  supabase: SessionClient,
  dealerId: string,
  customerId: string,
  coCustomerId: string,
): Promise<string | null> {
  if (!coCustomerId) return null;
  if (coCustomerId === customerId) {
    return "The second customer must be someone else.";
  }
  const found = await adminGetCustomer(supabase, dealerId, coCustomerId);
  return found ? null : "Pick the second customer again.";
}

// Create deal (SPEC 29): checks every pick belongs to this dealer, starts an
// open deal, then opens it
export async function createDealAction(
  values: CreateDeal,
  worksheet: SaleDetails,
): Promise<ActionResult> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  const parsed = createDealSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const deal = parsed.data;
  const typed = saleSchema.safeParse(worksheet);
  if (!typed.success) {
    return { ok: false, error: typed.error.issues[0].message };
  }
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

  // the picks decide these; the rest is the worksheet as typed
  const details = settleDeal(
    {
      ...typed.data,
      saleDate: deal.saleDate,
      deliveryDate: deal.deliveryDate,
      deliveryTime: deal.deliveryTime,
      salesPersonName: salesPerson?.fullName ?? "",
      salesPersonReg: salesPerson?.registrationNumber ?? "",
      managerName: manager?.fullName ?? "",
      managerReg: manager?.registrationNumber ?? "",
      odometer:
        typed.data.odometer ||
        (car.odometerKm === null ? "" : String(car.odometerKm)),
      comments: typed.data.comments || car.disclosures.slice(0, 600),
    },
    dealer.taxRateBps,
  );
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

// staff notes; they can change on any deal, delivered too
export async function saveDealNotesAction(
  saleId: string,
  notes: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isId(saleId)) return { ok: false, error: "Deal not found." };
  const parsed = dealNotesSchema.safeParse(notes);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const saved = await adminSaveDealNotes(
    await sessionClient(),
    dealer.id,
    saleId,
    parsed.data,
  );
  return saved
    ? { ok: true }
    : { ok: false, error: "Could not save the notes. Please try again." };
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

// saves an open deal: its worksheet, type and second buyer
export async function saveSaleAction(
  saleId: string,
  values: SaleDetails,
  parts: DealParts,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!isId(saleId)) return { ok: false, error: "Deal not found." };
  const parsed = saleSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const deal = dealPartsSchema.safeParse(parts);
  if (!deal.success) return { ok: false, error: deal.error.issues[0].message };
  const supabase = await sessionClient();
  const sale = await adminGetSale(supabase, dealer.id, saleId);
  if (!sale || sale.status !== "draft") {
    return { ok: false, error: "Only an open deal can be changed." };
  }
  const problem = await coCustomerProblem(
    supabase,
    dealer.id,
    sale.customerId,
    deal.data.coCustomerId,
  );
  if (problem) return { ok: false, error: problem };
  const saved = await adminSaveDraft(
    supabase,
    dealer.id,
    saleId,
    settleDeal(parsed.data, dealer.taxRateBps),
    deal.data,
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
  parts: DealParts,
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
  const deal = dealPartsSchema.safeParse(parts);
  if (!deal.success) return { ok: false, error: deal.error.issues[0].message };
  const problem = await coCustomerProblem(
    supabase,
    dealer.id,
    sale.customerId,
    deal.data.coCustomerId,
  );
  if (problem) return { ok: false, error: problem };
  const details = settleDeal(parsed.data, dealer.taxRateBps);
  // the type and second buyer are saved first: the final row is locked
  if (
    !(await adminSaveDraft(supabase, dealer.id, saleId, details, deal.data))
  ) {
    return failed;
  }
  const loaded = await adminGetParties(
    supabase,
    dealer,
    sale.customerId,
    sale.vehicleId,
    deal.data.coCustomerId || null,
  );
  if (!loaded) return failed;
  if (!sale.vehicleId || !loaded.parties.vehicle.vin) {
    return {
      ok: false,
      error: "This sale's car was removed or has no VIN. Start a new sale.",
    };
  }

  const snapshot = buildContract(loaded.parties, details, loaded.text);
  const done = await adminFinalizeSale(supabase, {
    dealerId: dealer.id,
    saleId,
    userId,
    details,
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
