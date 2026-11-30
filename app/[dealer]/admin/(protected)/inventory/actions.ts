"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { requireDealerMember } from "@/lib/auth/guards";
import {
  adminCountPhotos,
  createVehicle,
  deletePhoto,
  deleteVehicle,
  duplicateVehicle,
  insertPhoto,
  reorderPhotos,
  setVehicleStatus,
  updateVehicle,
  type SaveVehicleResult,
} from "@/lib/db/admin-vehicles";
import { vehiclePhotoPaths } from "@/lib/storage/paths";
import { filesExist, removeFiles } from "@/lib/storage/server";
import { sessionClient } from "@/lib/supabase/session";
import { currentDealerSlug } from "@/lib/tenant/current";
import { MAX_PHOTOS, VEHICLE_STATUSES } from "@/lib/validation/constants";
import {
  photoMetaSchema,
  vehicleFormSchema,
  vinSchema,
  type PhotoMeta,
  type VehicleFormInput,
} from "@/lib/validation/vehicle";
import { decodeVin } from "@/lib/vin/decode";
import type { DecodedVin } from "@/lib/vin/map";

const idSchema = z.uuid();
const TRY_AGAIN = "Something went wrong. Please try again.";
const NOT_FOUND = "This car no longer exists.";
const NEEDS_PRICE = "Add a price or turn on Call for price first.";

const fail = (error: string): ActionResult<never> => ({ ok: false, error });

// refreshes the public cache for this dealer's lists and, if given, one car page
function refreshCars(dealerId: string, vehicleId?: string) {
  updateTag(`dealer:${dealerId}:vehicles`);
  if (vehicleId) updateTag(`dealer:${dealerId}:vehicle:${vehicleId}`);
}

function saveMessage(result: Extract<SaveVehicleResult, { ok: false }>) {
  if (result.reason === "stock_taken") {
    return "Another car already uses this stock number.";
  }
  if (result.reason === "needs_price") return NEEDS_PRICE;
  if (result.reason === "not_found") return NOT_FOUND;
  return TRY_AGAIN;
}

export async function decodeVinAction(
  vin: string,
): Promise<ActionResult<DecodedVin>> {
  await requireDealerMember(await currentDealerSlug());
  const parsed = vinSchema.safeParse(vin);
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const decoded = await decodeVin(parsed.data);
  if (!decoded) {
    return fail("Could not read this VIN. Enter the details by hand.");
  }
  return { ok: true, data: decoded };
}

// creates a draft when vehicleId is null, otherwise saves the existing car
export async function saveVehicleAction(
  vehicleId: string | null,
  input: VehicleFormInput,
): Promise<ActionResult<{ id: string }>> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  const parsed = vehicleFormSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (vehicleId !== null && !idSchema.safeParse(vehicleId).success) {
    return fail(NOT_FOUND);
  }

  const supabase = await sessionClient();
  const result =
    vehicleId === null
      ? await createVehicle(supabase, dealer.id, userId, parsed.data)
      : await updateVehicle(supabase, dealer.id, vehicleId, parsed.data);
  if (!result.ok) return fail(saveMessage(result));

  refreshCars(dealer.id, result.id);
  return { ok: true, data: { id: result.id } };
}

export async function setVehicleStatusAction(
  vehicleId: string,
  status: string,
): Promise<ActionResult<{ noPhotos: boolean }>> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsedStatus = z.enum(VEHICLE_STATUSES).safeParse(status);
  if (!idSchema.safeParse(vehicleId).success || !parsedStatus.success) {
    return fail(NOT_FOUND);
  }

  const result = await setVehicleStatus(
    await sessionClient(),
    dealer.id,
    vehicleId,
    parsedStatus.data,
  );
  if (!result.ok) {
    if (result.reason === "needs_price") return fail(NEEDS_PRICE);
    return fail(result.reason === "not_found" ? NOT_FOUND : TRY_AGAIN);
  }

  refreshCars(dealer.id, vehicleId);
  return { ok: true, data: { noPhotos: result.noPhotos } };
}

// removes the car, its photo rows and its files
export async function deleteVehicleAction(
  vehicleId: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!idSchema.safeParse(vehicleId).success) return fail(NOT_FOUND);

  const supabase = await sessionClient();
  const paths = await deleteVehicle(supabase, dealer.id, vehicleId);
  if (paths === null) return fail(NOT_FOUND);
  await removeFiles(supabase, "vehicle-photos", paths);

  refreshCars(dealer.id, vehicleId);
  return { ok: true };
}

export async function duplicateVehicleAction(
  vehicleId: string,
): Promise<ActionResult<{ id: string }>> {
  const { dealer, userId } = await requireDealerMember(
    await currentDealerSlug(),
  );
  if (!idSchema.safeParse(vehicleId).success) return fail(NOT_FOUND);

  const id = await duplicateVehicle(
    await sessionClient(),
    dealer.id,
    userId,
    vehicleId,
  );
  if (!id) return fail(TRY_AGAIN);

  refreshCars(dealer.id);
  return { ok: true, data: { id } };
}

// records a photo after the browser uploaded both files
export async function addPhotoAction(
  vehicleId: string,
  meta: PhotoMeta,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const parsed = photoMetaSchema.safeParse(meta);
  if (!idSchema.safeParse(vehicleId).success || !parsed.success) {
    return fail(TRY_AGAIN);
  }

  const supabase = await sessionClient();
  if ((await adminCountPhotos(supabase, dealer.id, vehicleId)) >= MAX_PHOTOS) {
    return fail(`A car can have up to ${MAX_PHOTOS} photos.`);
  }

  const { photoId, ext, width, height, bytes } = parsed.data;
  const paths = vehiclePhotoPaths(dealer.id, vehicleId, photoId, ext);
  const folder = `${dealer.id}/${vehicleId}`;
  const names = [paths.full, paths.thumb].map((path) =>
    path.slice(folder.length + 1),
  );
  if (!(await filesExist(supabase, "vehicle-photos", folder, names))) {
    return fail("The photo did not upload. Please try again.");
  }

  const saved = await insertPhoto(supabase, {
    id: photoId,
    dealerId: dealer.id,
    vehicleId,
    pathFull: paths.full,
    pathThumb: paths.thumb,
    width,
    height,
    bytes,
  });
  if (!saved) return fail(TRY_AGAIN);

  refreshCars(dealer.id, vehicleId);
  return { ok: true };
}

export async function reorderPhotosAction(
  vehicleId: string,
  photoIds: string[],
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  const ids = z.array(idSchema).max(MAX_PHOTOS).safeParse(photoIds);
  if (!idSchema.safeParse(vehicleId).success || !ids.success) {
    return fail(TRY_AGAIN);
  }

  await reorderPhotos(await sessionClient(), dealer.id, vehicleId, ids.data);
  refreshCars(dealer.id, vehicleId);
  return { ok: true };
}

export async function deletePhotoAction(
  photoId: string,
): Promise<ActionResult> {
  const { dealer } = await requireDealerMember(await currentDealerSlug());
  if (!idSchema.safeParse(photoId).success) return fail(TRY_AGAIN);

  const supabase = await sessionClient();
  const removed = await deletePhoto(supabase, dealer.id, photoId);
  if (!removed) return fail("This photo no longer exists.");
  await removeFiles(supabase, "vehicle-photos", removed.paths);

  refreshCars(dealer.id, removed.vehicleId);
  return { ok: true };
}
