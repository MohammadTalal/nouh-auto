"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Facets } from "@/lib/db/models";
import {
  countActiveFilters,
  inventoryHref,
} from "@/lib/inventory/filter-links";
import type { InventoryFilters } from "@/lib/inventory/filters";
import { labelFor } from "@/lib/validation/constants";

const PRICES = [10000, 15000, 20000, 25000, 30000, 40000, 50000, 75000];
const KMS = [50000, 100000, 150000, 200000];
const selectClass =
  "h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground";

// The filters as a row of dropdowns above the cars (SPEC 27.1): one choice
// each, applied at once. They use the same URL as the side panel.
export function FilterDropdowns({
  facets,
  value,
  basePath,
  currentYear,
}: {
  facets: Facets;
  value: InventoryFilters;
  basePath: string;
  // this year, from the server: the "Year from" list counts back from it
  currentYear: number;
}) {
  const router = useRouter();
  const set = (change: Partial<InventoryFilters>) => {
    const next = { ...value, ...change, page: 1 };
    if (change.make) next.model = [];
    router.push(inventoryHref(basePath, next), { scroll: false });
  };
  const one = (list: string[]) => list[0] ?? "";
  const pick = (text: string) => (text ? [text] : []);
  const number = (text: string) => (text ? Number(text) : undefined);
  const make = one(value.make);
  const models = make ? (facets.modelsByMake[make] ?? []) : [];
  const years = Array.from({ length: 30 }, (_, at) => currentYear + 1 - at);
  const field = (
    label: string,
    current: string,
    onChange: (text: string) => void,
    options: Array<[string, string]>,
    disabled = false,
  ) => (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={current}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={selectClass}
      >
        <option value="">{label}</option>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section
      aria-label="Filters"
      data-filter-dropdowns
      className="flex flex-col gap-2 rounded-lg bg-card p-3 text-card-foreground"
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {field(
          "Body type",
          one(value.body),
          (text) => set({ body: pick(text) }),
          facets.bodies.map((body) => [
            body.value,
            `${labelFor(body.value)} (${body.count})`,
          ]),
        )}
        {field(
          "Max price",
          value.priceMax?.toString() ?? "",
          (text) => set({ priceMax: number(text) }),
          PRICES.map((price) => [
            String(price),
            `Up to $${price.toLocaleString("en-CA")}`,
          ]),
        )}
        {field(
          "Year from",
          value.yearMin?.toString() ?? "",
          (text) => set({ yearMin: number(text) }),
          years.map((year) => [String(year), `${year} or newer`]),
        )}
        {field(
          "Make",
          make,
          (text) => set({ make: pick(text) }),
          facets.makes.map((option) => [
            option.value,
            `${option.value} (${option.count})`,
          ]),
        )}
        {field(
          "Model",
          one(value.model),
          (text) => set({ model: pick(text) }),
          models.map((option) => [
            option.value,
            `${option.value} (${option.count})`,
          ]),
          !make,
        )}
        {field(
          "Max km",
          value.kmMax?.toString() ?? "",
          (text) => set({ kmMax: number(text) }),
          KMS.map((km) => [
            String(km),
            `Up to ${km.toLocaleString("en-CA")} km`,
          ]),
        )}
        {field(
          "Colour",
          one(value.color),
          (text) => set({ color: pick(text) }),
          facets.colors.map((option) => [
            option.value,
            `${labelFor(option.value)} (${option.count})`,
          ]),
        )}
        {field(
          "Transmission",
          one(value.transmission),
          (text) => set({ transmission: pick(text) }),
          facets.transmissions.map((option) => [
            option.value,
            labelFor(option.value),
          ]),
        )}
        {field(
          "Fuel type",
          one(value.fuel),
          (text) => set({ fuel: pick(text) }),
          facets.fuels.map((option) => [option.value, labelFor(option.value)]),
        )}
        {countActiveFilters(value) > 0 ? (
          <Link
            prefetch={false}
            href={inventoryHref(basePath, {
              ...value,
              make: [],
              model: [],
              body: [],
              color: [],
              transmission: [],
              fuel: [],
              yearMin: undefined,
              yearMax: undefined,
              priceMin: undefined,
              priceMax: undefined,
              kmMax: undefined,
              page: 1,
            })}
            className="flex min-h-11 items-center justify-center rounded-md border border-input px-3 text-sm underline"
          >
            Clear filters
          </Link>
        ) : null}
      </div>
    </section>
  );
}
