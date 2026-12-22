import { buildVehicleSlug } from "@/lib/inventory/slug";
import { colourText } from "@/lib/inventory/colours";
import { publicFileUrl } from "@/lib/storage/urls";
import type { SessionClient } from "@/lib/supabase/session";
import {
  formAnswers,
  type VehicleFormInput,
  type VehicleFormValues,
} from "@/lib/validation/vehicle";
import { readDisclosureDetails } from "@/lib/validation/disclosures";
import type { Database } from "./types";

type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"];
type VehicleInsert = Database["public"]["Tables"]["vehicles"]["Insert"];
export type VehicleStatus = Database["public"]["Enums"]["vehicle_status"];

export type AdminVehicleListItem = {
  id: string;
  status: VehicleStatus;
  title: string;
  stockNumber: string;
  priceCents: number | null;
  specialPriceCents: number | null;
  callForPrice: boolean;
  daysInStock: number;
  // the day the car came into stock, "2026-12-01"
  inStockOn: string;
  condition: "used" | "new";
  tags: string[];
  vin: string;
  exteriorColor: string;
  odometerKm: number | null;
  isFeatured: boolean;
  transmission: string;
  bodyType: string;
  createdAt: string;
  updatedAt: string;
  thumbUrl: string | null;
  photoCount: number;
  views30Days: number;
};

export type AdminPhoto = {
  id: string;
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  alt: string;
};

export type AdminVehicle = {
  id: string;
  status: VehicleStatus;
  slug: string;
  title: string;
  hasPrice: boolean;
  values: VehicleFormInput;
  photos: AdminPhoto[];
};

export type AdminVehicleFilters = {
  q?: string;
  status?: VehicleStatus;
  sort?: "newest" | "oldest" | "price_asc" | "price_desc" | "year_desc";
};

export type SaveVehicleResult =
  | { ok: true; id: string }
  | {
      ok: false;
      reason: "stock_taken" | "needs_price" | "not_found" | "error";
    };

export type StatusResult =
  | { ok: true; noPhotos: boolean }
  | { ok: false; reason: "needs_price" | "not_found" | "error" };

const DAY_MS = 86_400_000;
const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";

const titleOf = (row: Pick<VehicleRow, "year" | "make" | "model" | "trim">) =>
  [row.year, row.make, row.model, row.trim].filter(Boolean).join(" ");

function saveError(code: string | undefined): SaveVehicleResult {
  if (code === UNIQUE_VIOLATION) return { ok: false, reason: "stock_taken" };
  if (code === CHECK_VIOLATION) return { ok: false, reason: "needs_price" };
  return { ok: false, reason: "error" };
}

// form values to table columns; money goes from dollars to cents
function toColumns(values: VehicleFormValues) {
  return {
    stock_number: values.stockNumber,
    vin: values.vin ?? null,
    condition: values.condition,
    in_stock_on: values.inStockOn,
    show_vin: values.showVin,
    tags: values.tags,
    year: values.year,
    make: values.make,
    model: values.model,
    trim: values.trim ?? null,
    body_type: values.bodyType ?? null,
    odometer_km: values.odometerKm ?? null,
    exterior_color: values.exteriorColor ?? null,
    interior_color: values.interiorColor ?? null,
    exterior_color_name: values.exteriorColorName ?? null,
    interior_color_name: values.interiorColorName ?? null,
    transmission: values.transmission ?? null,
    drivetrain: values.drivetrain ?? null,
    fuel_type: values.fuelType ?? null,
    engine: values.engine ?? null,
    cylinders: values.cylinders ?? null,
    doors: values.doors ?? null,
    seats: values.seats ?? null,
    fuel_city_l100km: values.fuelCityL100km ?? null,
    fuel_hwy_l100km: values.fuelHwyL100km ?? null,
    price_cents:
      values.priceDollars === undefined ? null : values.priceDollars * 100,
    special_price_cents:
      values.specialPriceDollars === undefined
        ? null
        : values.specialPriceDollars * 100,
    call_for_price: values.callForPrice,
    is_featured: values.isFeatured,
    description: values.description ?? null,
    features: values.features,
    disclosures: values.disclosures ?? null,
    history_report_url: values.historyReportUrl ?? null,
    repair_report_url: values.repairReportUrl ?? null,
    window_sticker_url: values.windowStickerUrl ?? null,
    video_url: values.videoUrl ?? null,
    disclosure_details: {
      brand: values.disclosureBrand,
      answers: values.disclosureAnswers,
      appraisalOdometerKm: values.appraisalOdometerKm ?? null,
      repairsTotalCents:
        values.repairsTotalDollars === undefined
          ? null
          : values.repairsTotalDollars * 100,
    },
  };
}

// table row to the values the form starts from
function toFormValues(row: VehicleRow): VehicleFormInput {
  const text = (value: string | number | null) =>
    value === null ? "" : String(value);
  const disclosure = readDisclosureDetails(row.disclosure_details);
  return {
    stockNumber: row.stock_number,
    vin: text(row.vin),
    condition: row.condition === "new" ? "new" : "used",
    inStockOn: row.in_stock_on,
    showVin: row.show_vin,
    tags: row.tags,
    year: row.year,
    make: row.make,
    model: row.model,
    trim: text(row.trim),
    bodyType: text(row.body_type),
    odometerKm: text(row.odometer_km),
    exteriorColor: text(row.exterior_color),
    interiorColor: text(row.interior_color),
    exteriorColorName: text(row.exterior_color_name),
    interiorColorName: text(row.interior_color_name),
    transmission: text(row.transmission),
    drivetrain: text(row.drivetrain),
    fuelType: text(row.fuel_type),
    engine: text(row.engine),
    cylinders: text(row.cylinders),
    doors: text(row.doors),
    seats: text(row.seats),
    fuelCityL100km: text(row.fuel_city_l100km),
    fuelHwyL100km: text(row.fuel_hwy_l100km),
    priceDollars: row.price_cents === null ? "" : String(row.price_cents / 100),
    specialPriceDollars:
      row.special_price_cents === null
        ? ""
        : String(row.special_price_cents / 100),
    callForPrice: row.call_for_price,
    isFeatured: row.is_featured,
    description: text(row.description),
    features: row.features as VehicleFormInput["features"],
    disclosures: text(row.disclosures),
    historyReportUrl: text(row.history_report_url),
    repairReportUrl: text(row.repair_report_url),
    windowStickerUrl: text(row.window_sticker_url),
    videoUrl: text(row.video_url),
    disclosureBrand: disclosure.brand,
    disclosureAnswers: formAnswers(disclosure.answers),
    appraisalOdometerKm: text(disclosure.appraisalOdometerKm),
    repairsTotalDollars:
      disclosure.repairsTotalCents === null
        ? ""
        : String(disclosure.repairsTotalCents / 100),
  };
}

// all cars of one dealer for the admin table, with search, status filter and sort
export async function adminListVehicles(
  supabase: SessionClient,
  dealerId: string,
  filters: AdminVehicleFilters,
): Promise<AdminVehicleListItem[]> {
  let query = supabase
    .from("vehicles")
    .select(
      "id, status, year, make, model, trim, stock_number, vin, exterior_color, odometer_km, is_featured, transmission, body_type, price_cents, special_price_cents, call_for_price, created_at, updated_at, sold_at, in_stock_on, condition, tags, exterior_color_name, vehicle_photos(path_thumb, sort_order)",
    )
    .eq("dealer_id", dealerId);

  if (filters.status) query = query.eq("status", filters.status);

  const term = (filters.q ?? "").replace(/[^a-zA-Z0-9 -]/g, "").trim();
  if (term) {
    const like = `%${term}%`;
    const parts = [
      `make.ilike.${like}`,
      `model.ilike.${like}`,
      `stock_number.ilike.${like}`,
      `vin.ilike.${like}`,
    ];
    if (/^\d{4}$/.test(term)) parts.push(`year.eq.${term}`);
    query = query.or(parts.join(","));
  }

  const sort = filters.sort ?? "newest";
  if (sort === "price_asc" || sort === "price_desc") {
    query = query.order("effective_price_cents", {
      ascending: sort === "price_asc",
      nullsFirst: false,
    });
  } else if (sort === "year_desc") {
    query = query.order("year", { ascending: false });
  }
  query = query.order("created_at", { ascending: sort === "oldest" });

  const { data, error } = await query;
  if (error) throw new Error(`adminListVehicles failed: ${error.message}`);

  // views for the last 30 days, summed per car
  const since = new Date(Date.now() - 30 * DAY_MS).toISOString().slice(0, 10);
  const { data: viewRows } = await supabase
    .from("vehicle_views")
    .select("vehicle_id, views")
    .eq("dealer_id", dealerId)
    .gte("day", since);
  const views = new Map<string, number>();
  for (const row of viewRows ?? []) {
    views.set(row.vehicle_id, (views.get(row.vehicle_id) ?? 0) + row.views);
  }

  return data.map((row) => {
    const photos = [...row.vehicle_photos].sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    const end = row.sold_at ? new Date(row.sold_at).getTime() : Date.now();
    return {
      id: row.id,
      status: row.status,
      title: titleOf(row),
      stockNumber: row.stock_number,
      priceCents: row.price_cents,
      specialPriceCents: row.special_price_cents,
      callForPrice: row.call_for_price,
      // counted from the in-stock date, at midnight UTC
      daysInStock: Math.max(
        0,
        Math.floor((end - Date.parse(`${row.in_stock_on}T00:00:00Z`)) / DAY_MS),
      ),
      inStockOn: row.in_stock_on,
      condition: row.condition === "new" ? "new" : "used",
      tags: row.tags,
      vin: row.vin ?? "",
      exteriorColor:
        colourText(row.exterior_color, row.exterior_color_name) ?? "",
      odometerKm: row.odometer_km,
      isFeatured: row.is_featured,
      transmission: row.transmission ?? "",
      bodyType: row.body_type ?? "",
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      thumbUrl: publicFileUrl("vehicle-photos", photos[0]?.path_thumb ?? null),
      photoCount: photos.length,
      views30Days: views.get(row.id) ?? 0,
    };
  });
}

// one car with its photos, or null when it is not this dealer's
export async function adminGetVehicle(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
): Promise<AdminVehicle | null> {
  const { data: row } = await supabase
    .from("vehicles")
    .select("*, vehicle_photos(*)")
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .maybeSingle();
  if (!row) return null;

  const title = titleOf(row);
  const photos = [...row.vehicle_photos]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((photo) => ({
      id: photo.id,
      fullUrl: publicFileUrl("vehicle-photos", photo.path_full) ?? "",
      thumbUrl: publicFileUrl("vehicle-photos", photo.path_thumb) ?? "",
      width: photo.width,
      height: photo.height,
      alt: photo.alt ?? title,
    }));

  return {
    id: row.id,
    status: row.status,
    slug: row.slug,
    title,
    hasPrice: row.price_cents !== null || row.call_for_price,
    values: toFormValues(row),
    photos,
  };
}

// adds a new car as a draft
export async function createVehicle(
  supabase: SessionClient,
  dealerId: string,
  userId: string,
  values: VehicleFormValues,
): Promise<SaveVehicleResult> {
  const { data, error } = await supabase
    .from("vehicles")
    .insert({
      ...toColumns(values),
      dealer_id: dealerId,
      created_by: userId,
      status: "draft",
      slug: buildVehicleSlug(values),
    })
    .select("id")
    .single();
  if (error || !data) return saveError(error?.code);
  return { ok: true, id: data.id };
}

// saves the form; the slug is rebuilt only while the car was never published (SPEC 9.2)
export async function updateVehicle(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
  values: VehicleFormValues,
): Promise<SaveVehicleResult> {
  const { data: current } = await supabase
    .from("vehicles")
    .select("published_at")
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .maybeSingle();
  if (!current) return { ok: false, reason: "not_found" };

  const columns = toColumns(values);
  const { error } = await supabase
    .from("vehicles")
    .update(
      current.published_at
        ? columns
        : { ...columns, slug: buildVehicleSlug(values) },
    )
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId);
  if (error) return saveError(error.code);
  return { ok: true, id: vehicleId };
}

// changes the status with the rules in SPEC 9.1
export async function setVehicleStatus(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
  status: VehicleStatus,
): Promise<StatusResult> {
  const { data: car } = await supabase
    .from("vehicles")
    .select(
      "status, price_cents, call_for_price, published_at, vehicle_photos(id)",
    )
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .maybeSingle();
  if (!car) return { ok: false, reason: "not_found" };

  if (
    status === "available" &&
    car.price_cents === null &&
    !car.call_for_price
  ) {
    return { ok: false, reason: "needs_price" };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("vehicles")
    .update({
      status,
      sold_at: status === "sold" ? now : null,
      published_at:
        status !== "draft" && !car.published_at ? now : car.published_at,
    })
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId);
  if (error) return { ok: false, reason: "error" };

  return {
    ok: true,
    noPhotos: status === "available" && car.vehicle_photos.length === 0,
  };
}

// deletes the car and its photo rows; returns the file paths to remove from storage
export async function deleteVehicle(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
): Promise<string[] | null> {
  const { data: photos } = await supabase
    .from("vehicle_photos")
    .select("path_full, path_thumb")
    .eq("dealer_id", dealerId)
    .eq("vehicle_id", vehicleId);

  const { data: deleted } = await supabase
    .from("vehicles")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .select("id");
  if (!deleted || deleted.length === 0) return null;

  return (photos ?? []).flatMap((photo) => [photo.path_full, photo.path_thumb]);
}

// copies a car into a new draft with no photos
export async function duplicateVehicle(
  supabase: SessionClient,
  dealerId: string,
  userId: string,
  vehicleId: string,
): Promise<string | null> {
  const { data: source } = await supabase
    .from("vehicles")
    .select("*")
    .eq("dealer_id", dealerId)
    .eq("id", vehicleId)
    .maybeSingle();
  if (!source) return null;

  for (let attempt = 1; attempt <= 5; attempt++) {
    const stockNumber = `${source.stock_number}-COPY${attempt === 1 ? "" : attempt}`;
    const copy: VehicleInsert = {
      ...source,
      id: undefined,
      effective_price_cents: undefined,
      created_at: undefined,
      updated_at: undefined,
      status: "draft",
      stock_number: stockNumber,
      slug: buildVehicleSlug({
        year: source.year,
        make: source.make,
        model: source.model,
        trim: source.trim,
        stockNumber,
      }),
      is_featured: false,
      // the copy comes into stock today
      in_stock_on: undefined,
      published_at: null,
      sold_at: null,
      created_by: userId,
    };
    const { data, error } = await supabase
      .from("vehicles")
      .insert(copy)
      .select("id")
      .single();
    if (data) return data.id;
    if (error?.code !== UNIQUE_VIOLATION) return null;
  }
  return null;
}

export async function adminCountPhotos(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
): Promise<number> {
  const { count } = await supabase
    .from("vehicle_photos")
    .select("id", { count: "exact", head: true })
    .eq("dealer_id", dealerId)
    .eq("vehicle_id", vehicleId);
  return count ?? 0;
}

// adds a photo row after both files are in storage; it goes last in the order
export async function insertPhoto(
  supabase: SessionClient,
  photo: {
    id: string;
    dealerId: string;
    vehicleId: string;
    pathFull: string;
    pathThumb: string;
    width: number;
    height: number;
    bytes: number;
  },
): Promise<boolean> {
  const { data: last } = await supabase
    .from("vehicle_photos")
    .select("sort_order")
    .eq("vehicle_id", photo.vehicleId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("vehicle_photos").insert({
    id: photo.id,
    dealer_id: photo.dealerId,
    vehicle_id: photo.vehicleId,
    path_full: photo.pathFull,
    path_thumb: photo.pathThumb,
    width: photo.width,
    height: photo.height,
    bytes: photo.bytes,
    sort_order: (last?.sort_order ?? -1) + 1,
  });
  return !error;
}

// saves a new photo order; the first id becomes the cover
export async function reorderPhotos(
  supabase: SessionClient,
  dealerId: string,
  vehicleId: string,
  photoIds: string[],
): Promise<void> {
  await Promise.all(
    photoIds.map((id, index) =>
      supabase
        .from("vehicle_photos")
        .update({ sort_order: index })
        .eq("dealer_id", dealerId)
        .eq("vehicle_id", vehicleId)
        .eq("id", id),
    ),
  );
}

// deletes one photo row; returns its vehicle and file paths
export async function deletePhoto(
  supabase: SessionClient,
  dealerId: string,
  photoId: string,
): Promise<{ vehicleId: string; paths: string[] } | null> {
  const { data } = await supabase
    .from("vehicle_photos")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", photoId)
    .select("vehicle_id, path_full, path_thumb");
  const photo = data?.[0];
  if (!photo) return null;
  return {
    vehicleId: photo.vehicle_id,
    paths: [photo.path_full, photo.path_thumb],
  };
}
