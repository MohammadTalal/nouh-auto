import { z } from "zod";
import {
  BODY_TYPES,
  FUEL_TYPES,
  TRANSMISSIONS,
} from "@/lib/validation/constants";

export const SORTS = [
  "newest",
  "price_asc",
  "price_desc",
  "year_desc",
  "km_asc",
] as const;
export const PAGE_SIZE = 24;

export type PublicStatus = "coming_soon" | "available" | "sold";
type RawParams = Record<string, string | string[] | undefined>;

// "a,b" or repeated params to a clean list
const list = z
  .preprocess(
    (value) =>
      (Array.isArray(value) ? value : [value])
        .flatMap((item) => (typeof item === "string" ? item.split(",") : []))
        .map((item) => item.trim())
        .filter(Boolean),
    z.array(z.string().max(60)),
  )
  .transform((items) => [...new Set(items)].slice(0, 30))
  .catch([]);

const allowed = (values: readonly string[]) =>
  list.transform((items) => items.filter((item) => values.includes(item)));

const whole = (min: number, max: number) =>
  z
    .preprocess(
      (value) =>
        typeof value === "string" && /^\d{1,9}$/.test(value)
          ? Number(value)
          : undefined,
      z.number().int().min(min).max(max).optional(),
    )
    .catch(undefined);

// one schema for the inventory URL; unknown or invalid params are ignored (SPEC 10)
const filtersSchema = z.object({
  make: list,
  model: list,
  body: allowed(BODY_TYPES),
  yearMin: whole(1900, 2100),
  yearMax: whole(1900, 2100),
  priceMin: whole(0, 10_000_000),
  priceMax: whole(0, 10_000_000),
  kmMax: whole(0, 2_000_000),
  transmission: allowed(TRANSMISSIONS),
  fuel: allowed(FUEL_TYPES),
  color: list,
  sort: z.enum(SORTS).catch("newest"),
  page: whole(1, 10_000).transform((page) => page ?? 1),
});

export type InventoryFilters = z.infer<typeof filtersSchema>;

export function parseFilters(params: RawParams): InventoryFilters {
  const filters = filtersSchema.parse(params);
  // models are offered only when exactly one make is picked
  return filters.make.length === 1 ? filters : { ...filters, model: [] };
}

const LIST_KEYS = [
  "make",
  "model",
  "body",
  "transmission",
  "fuel",
  "color",
] as const;
const NUMBER_KEYS = [
  "yearMin",
  "yearMax",
  "priceMin",
  "priceMax",
  "kmMax",
] as const;

// number of filters in use, for the "Filters (3)" button
export function countActiveFilters(filters: InventoryFilters): number {
  return (
    LIST_KEYS.filter((key) => filters[key].length > 0).length +
    NUMBER_KEYS.filter((key) => filters[key] !== undefined).length
  );
}

// builds the link for a set of filters; defaults are left out of the URL
export function inventoryHref(
  basePath: string,
  filters: InventoryFilters,
): string {
  const params = new URLSearchParams();
  for (const key of LIST_KEYS) {
    if (filters[key].length > 0) params.set(key, filters[key].join(","));
  }
  for (const key of NUMBER_KEYS) {
    const value = filters[key];
    if (value !== undefined) params.set(key, String(value));
  }
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export type FilterColumn =
  | "make"
  | "model"
  | "body_type"
  | "transmission"
  | "fuel_type"
  | "exterior_color";
export type RangeColumn = "year" | "effective_price_cents" | "odometer_km";
export type OrderColumn =
  RangeColumn | "call_for_price" | "published_at" | "sold_at" | "created_at";

export type QuerySpec = {
  anyOf: Array<[FilterColumn, string[]]>;
  atLeast: Array<[RangeColumn, number]>;
  atMost: Array<[RangeColumn, number]>;
  pricedOnly: boolean;
  order: Array<{ column: OrderColumn; ascending: boolean }>;
  from: number;
  to: number;
};

// turns filters into a plain description of the database query
export function buildQuerySpec(
  filters: InventoryFilters,
  status: PublicStatus,
): QuerySpec {
  const anyOf = (
    [
      ["make", filters.make],
      ["model", filters.model],
      ["body_type", filters.body],
      ["transmission", filters.transmission],
      ["fuel_type", filters.fuel],
      ["exterior_color", filters.color],
    ] as Array<[FilterColumn, string[]]>
  ).filter(([, values]) => values.length > 0);

  const atLeast: QuerySpec["atLeast"] = [];
  const atMost: QuerySpec["atMost"] = [];
  if (filters.yearMin !== undefined) atLeast.push(["year", filters.yearMin]);
  if (filters.yearMax !== undefined) atMost.push(["year", filters.yearMax]);
  if (filters.priceMin !== undefined) {
    atLeast.push(["effective_price_cents", filters.priceMin * 100]);
  }
  if (filters.priceMax !== undefined) {
    atMost.push(["effective_price_cents", filters.priceMax * 100]);
  }
  if (filters.kmMax !== undefined) atMost.push(["odometer_km", filters.kmMax]);

  // cars with no price sort last in price sorts; "call for price" counts as no price
  const order: QuerySpec["order"] = [];
  if (filters.sort === "price_asc" || filters.sort === "price_desc") {
    order.push({ column: "call_for_price", ascending: true });
    order.push({
      column: "effective_price_cents",
      ascending: filters.sort === "price_asc",
    });
  } else if (filters.sort === "year_desc") {
    order.push({ column: "year", ascending: false });
  } else if (filters.sort === "km_asc") {
    order.push({ column: "odometer_km", ascending: true });
  }
  order.push({
    column: status === "sold" ? "sold_at" : "published_at",
    ascending: false,
  });
  order.push({ column: "created_at", ascending: false });

  const from = (filters.page - 1) * PAGE_SIZE;
  return {
    anyOf,
    atLeast,
    atMost,
    pricedOnly:
      filters.priceMin !== undefined || filters.priceMax !== undefined,
    order,
    from,
    to: from + PAGE_SIZE - 1,
  };
}
