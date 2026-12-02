// Link helpers for inventory filters. No validation library here, so the
// browser bundle of the public pages stays small.
import type { InventoryFilters } from "./filters";

export const LIST_KEYS = [
  "make",
  "model",
  "body",
  "transmission",
  "fuel",
  "color",
] as const;
export const NUMBER_KEYS = [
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
  if (filters.view) params.set("view", filters.view);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

// a filtered page is its own canonical only when it filters by make and/or body (SPEC 16)
export function canonicalInventoryPath(
  basePath: string,
  filters: InventoryFilters,
): string {
  const onlyMakeAndBody =
    filters.page === 1 &&
    filters.sort === "newest" &&
    countActiveFilters({ ...filters, make: [], body: [] }) === 0;
  return onlyMakeAndBody
    ? inventoryHref(basePath, { ...filters, view: undefined })
    : basePath;
}
