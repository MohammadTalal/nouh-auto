import { cacheLife, cacheTag } from "next/cache";
import {
  buildQuerySpec,
  type InventoryFilters,
  type PublicStatus,
} from "@/lib/inventory/filters";
import { publicFileUrl } from "@/lib/storage/urls";
import { colourText } from "@/lib/inventory/colours";
import { publicClient } from "@/lib/supabase/public";
import { readDisclosureDetails } from "@/lib/validation/disclosures";
import type {
  FacetOption,
  Facets,
  Photo,
  VehicleCardData,
  VehicleDetail,
} from "./models";
import type { Database } from "./types";

type PhotoRow = Pick<
  Database["public"]["Tables"]["vehicle_photos"]["Row"],
  "id" | "path_full" | "path_thumb" | "width" | "height" | "alt" | "sort_order"
>;
type CardRow = Pick<
  Database["public"]["Tables"]["vehicles"]["Row"],
  | "id"
  | "slug"
  | "status"
  | "year"
  | "make"
  | "model"
  | "trim"
  | "odometer_km"
  | "transmission"
  | "drivetrain"
  | "fuel_type"
  | "price_cents"
  | "special_price_cents"
  | "call_for_price"
  | "stock_number"
  | "vin"
  | "engine"
  | "exterior_color"
  | "interior_color"
  | "fuel_city_l100km"
  | "fuel_hwy_l100km"
  | "history_report_url"
  | "tags"
  | "condition"
  | "show_vin"
  | "exterior_color_name"
  | "interior_color_name"
> & { vehicle_photos: PhotoRow[] };

const PHOTO_COLUMNS =
  "vehicle_photos(id, path_full, path_thumb, width, height, alt, sort_order)";
const CARD_COLUMNS = `id, slug, status, year, make, model, trim, odometer_km, transmission, drivetrain, fuel_type, price_cents, special_price_cents, call_for_price, stock_number, vin, engine, exterior_color, interior_color, fuel_city_l100km, fuel_hwy_l100km, history_report_url, tags, condition, show_vin, exterior_color_name, interior_color_name, ${PHOTO_COLUMNS}`;

const listTag = (dealerId: string) => `dealer:${dealerId}:vehicles`;

function toPhotos(rows: PhotoRow[], title: string): Photo[] {
  return [...rows]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => ({
      id: row.id,
      fullUrl: publicFileUrl("vehicle-photos", row.path_full) ?? "",
      thumbUrl: publicFileUrl("vehicle-photos", row.path_thumb) ?? "",
      width: row.width,
      height: row.height,
      alt: row.alt ?? title,
    }));
}

const titleOf = (row: CardRow) =>
  [row.year, row.make, row.model, row.trim].filter(Boolean).join(" ");

function toCard(row: CardRow): VehicleCardData {
  const photos = toPhotos(row.vehicle_photos, titleOf(row));
  return {
    id: row.id,
    slug: row.slug,
    status: row.status as VehicleCardData["status"],
    year: row.year,
    make: row.make,
    model: row.model,
    trim: row.trim,
    odometerKm: row.odometer_km,
    transmission: row.transmission,
    drivetrain: row.drivetrain,
    fuelType: row.fuel_type,
    priceCents: row.price_cents,
    specialPriceCents: row.special_price_cents,
    callForPrice: row.call_for_price,
    cover: photos[0] ?? null,
    photoCount: photos.length,
    stockNumber: row.stock_number,
    // the dealer may keep the VIN off the site
    vin: row.show_vin ? row.vin : null,
    engine: row.engine,
    // the maker's colour name when there is one; filters use the plain colour
    exteriorColor: colourText(row.exterior_color, row.exterior_color_name),
    interiorColor: colourText(row.interior_color, row.interior_color_name),
    fuelCityL100km: row.fuel_city_l100km,
    fuelHwyL100km: row.fuel_hwy_l100km,
    historyReportUrl: row.history_report_url,
    tags: row.tags,
    condition: row.condition === "new" ? "new" : "used",
  };
}

// one page of a dealer's cars with one status, filtered and sorted (SPEC 10)
export async function listVehicles(
  dealerId: string,
  status: PublicStatus,
  filters: InventoryFilters,
): Promise<{ items: VehicleCardData[]; total: number }> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  // models picked across several makes need to know which make each belongs to
  const modelsByMake =
    filters.model.length > 0 && filters.make.length > 1
      ? Object.fromEntries(
          Object.entries((await getFacets(dealerId, status)).modelsByMake).map(
            ([make, options]) => [make, options.map((option) => option.value)],
          ),
        )
      : undefined;
  const spec = buildQuerySpec(filters, status, modelsByMake);
  let query = publicClient()
    .from("vehicles")
    .select(CARD_COLUMNS, { count: "exact" })
    .eq("dealer_id", dealerId)
    .eq("status", status);

  for (const [column, values] of spec.anyOf) query = query.in(column, values);
  if (spec.either) {
    // the values come from the dealer's own cars, never straight from the URL
    const quoted = (values: string[]) =>
      values.map((value) => `"${value.replace(/["\\]/g, "\\$&")}"`).join(",");
    query = query.or(
      `model.in.(${quoted(spec.either.models)}),make.in.(${quoted(spec.either.makes)})`,
    );
  }
  for (const [column, value] of spec.atLeast) query = query.gte(column, value);
  for (const [column, value] of spec.atMost) query = query.lte(column, value);
  if (spec.pricedOnly) {
    query = query
      .eq("call_for_price", false)
      .not("effective_price_cents", "is", null);
  }
  for (const { column, ascending } of spec.order) {
    query = query.order(column, { ascending, nullsFirst: false });
  }

  const { data, count, error } = await query.range(spec.from, spec.to);
  // a page past the end is not an error for the shopper
  if (error) return { items: [], total: count ?? 0 };
  return { items: data.map(toCard), total: count ?? 0 };
}

function countBy(values: Array<string | null>): FacetOption[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
}

// filter choices and counts from the dealer's own cars with this status
export async function getFacets(
  dealerId: string,
  status: PublicStatus,
): Promise<Facets> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  const { data, error } = await publicClient()
    .from("vehicles")
    .select("make, model, body_type, transmission, fuel_type, exterior_color")
    .eq("dealer_id", dealerId)
    .eq("status", status)
    .limit(2000);
  if (error) throw new Error(`getFacets failed: ${error.message}`);

  const makes = countBy(data.map((row) => row.make));
  return {
    total: data.length,
    makes,
    modelsByMake: Object.fromEntries(
      makes.map(({ value }) => [
        value,
        countBy(
          data.filter((row) => row.make === value).map((row) => row.model),
        ),
      ]),
    ),
    bodies: countBy(data.map((row) => row.body_type)),
    transmissions: countBy(data.map((row) => row.transmission)),
    fuels: countBy(data.map((row) => row.fuel_type)),
    colors: countBy(data.map((row) => row.exterior_color)),
  };
}

// one public car page; drafts are never returned
export async function getVehicleBySlug(
  dealerId: string,
  slug: string,
): Promise<VehicleDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  const { data: row, error } = await publicClient()
    .from("vehicles")
    .select(`*, ${PHOTO_COLUMNS}`)
    .eq("dealer_id", dealerId)
    .eq("slug", slug)
    .neq("status", "draft")
    .maybeSingle();
  if (error) throw new Error(`getVehicleBySlug failed: ${error.message}`);
  if (!row) return null;

  cacheTag(`dealer:${dealerId}:vehicle:${row.id}`);
  return {
    ...toCard(row),
    photos: toPhotos(row.vehicle_photos, titleOf(row)),
    stockNumber: row.stock_number,
    bodyType: row.body_type,
    engine: row.engine,
    cylinders: row.cylinders,
    doors: row.doors,
    seats: row.seats,
    fuelCityL100km: row.fuel_city_l100km,
    fuelHwyL100km: row.fuel_hwy_l100km,
    description: row.description,
    features: row.features,
    disclosures: row.disclosures,
    historyReportUrl: row.history_report_url,
    repairReportUrl: row.repair_report_url,
    windowStickerUrl: row.window_sticker_url,
    videoUrl: row.video_url,
    disclosureDetails: readDisclosureDetails(row.disclosure_details),
    soldAt: row.sold_at,
  };
}

// available cars with the same body type or a price within 20% (SPEC 3.10)
export async function listSimilarVehicles(
  dealerId: string,
  vehicleId: string,
  bodyType: string | null,
  priceCents: number | null,
): Promise<VehicleCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  const alike: string[] = [];
  if (bodyType && /^[a-z_]+$/.test(bodyType)) {
    alike.push(`body_type.eq.${bodyType}`);
  }
  if (priceCents !== null) {
    const low = Math.round(priceCents * 0.8);
    const high = Math.round(priceCents * 1.2);
    alike.push(
      `and(effective_price_cents.gte.${low},effective_price_cents.lte.${high})`,
    );
  }

  let query = publicClient()
    .from("vehicles")
    .select(CARD_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("status", "available")
    .neq("id", vehicleId);
  if (alike.length > 0) query = query.or(alike.join(","));

  const { data } = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(4);
  return (data ?? []).map(toCard);
}

// every public car's slug and last change, for the sitemap
export async function listVehiclePaths(
  dealerId: string,
): Promise<Array<{ slug: string; updatedAt: string }>> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  const { data } = await publicClient()
    .from("vehicles")
    .select("slug, updated_at")
    .eq("dealer_id", dealerId)
    .neq("status", "draft")
    .order("updated_at", { ascending: false })
    .limit(5000);
  return (data ?? []).map((row) => ({
    slug: row.slug,
    updatedAt: row.updated_at,
  }));
}

// available cars as short options, for the test-drive picker
export async function listVehicleOptions(
  dealerId: string,
): Promise<Array<{ id: string; title: string }>> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  const { data } = await publicClient()
    .from("vehicles")
    .select("id, year, make, model, trim")
    .eq("dealer_id", dealerId)
    .eq("status", "available")
    .order("make")
    .order("model")
    .limit(500);
  return (data ?? []).map((row) => ({
    id: row.id,
    title: [row.year, row.make, row.model, row.trim].filter(Boolean).join(" "),
  }));
}

// cars for the home page: featured first, then the newest, up to six
export async function listFeaturedVehicles(
  dealerId: string,
): Promise<VehicleCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(listTag(dealerId));

  const { data } = await publicClient()
    .from("vehicles")
    .select(CARD_COLUMNS)
    .eq("dealer_id", dealerId)
    .eq("status", "available")
    .order("is_featured", { ascending: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(6);
  return (data ?? []).map(toCard);
}
