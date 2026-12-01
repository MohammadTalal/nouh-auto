"use client";

import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FacetOption, Facets } from "@/lib/db/models";
import {
  countActiveFilters,
  inventoryHref,
} from "@/lib/inventory/filter-links";
import type { InventoryFilters } from "@/lib/inventory/filters";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";

type Props = {
  facets: Facets;
  value: InventoryFilters;
  basePath: string;
  // the dealer's choice of look and place (Settings, Branding)
  look?: "list" | "card" | "boxes" | "chips";
  place?: "left" | "right" | "top";
};

type ListKey = "make" | "model" | "body" | "transmission" | "fuel" | "color";
const NUMBER_KEYS = [
  "priceMin",
  "priceMax",
  "yearMin",
  "yearMax",
  "kmMax",
] as const;
type NumberKey = (typeof NUMBER_KEYS)[number];

const same = (text: string) => text;
const numbersOf = (filters: InventoryFilters) =>
  Object.fromEntries(
    NUMBER_KEYS.map((key) => [key, filters[key]?.toString() ?? ""]),
  ) as Record<NumberKey, string>;

// every filter lives in the URL; changing one goes back to page 1 (SPEC 10)
export function FilterPanel({
  facets,
  value,
  basePath,
  look = "list",
  place = "left",
}: Props) {
  // one block of filters: a line above it, or its own box
  const block =
    look === "boxes" ? "mb-3 rounded-lg border bg-card p-3" : "border-t py-3";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(value);
  const [local, setLocal] = useState(value);
  const [numbers, setNumbers] = useState(() => numbersOf(value));

  // ticks show at once; the server's filters take over when they arrive.
  // Typed numbers are kept unless the URL's numbers really changed.
  if (value !== seen) {
    if (NUMBER_KEYS.some((key) => value[key] !== seen[key])) {
      setNumbers(numbersOf(value));
    }
    setSeen(value);
    setLocal(value);
  }
  const active = countActiveFilters(local);

  const apply = (change: Partial<InventoryFilters>) => {
    const next = { ...local, ...change, page: 1 };
    // a model stays only while its make is picked
    next.model = next.model.filter((model) =>
      next.make.some((make) =>
        (facets.modelsByMake[make] ?? []).some(
          (option) => option.value === model,
        ),
      ),
    );
    setLocal(next);
    router.push(inventoryHref(basePath, next), { scroll: false });
  };

  const toggle = (key: ListKey, option: string) =>
    apply({
      [key]: local[key].includes(option)
        ? local[key].filter((item) => item !== option)
        : [...local[key], option],
    });

  const applyNumbers = () => {
    const read = (key: NumberKey) => {
      const digits = numbers[key].replace(/[^\d]/g, "");
      return digits ? Number(digits) : undefined;
    };
    apply(Object.fromEntries(NUMBER_KEYS.map((key) => [key, read(key)])));
  };

  const group = (
    key: ListKey,
    title: string,
    options: FacetOption[],
    display: (text: string) => string = same,
  ) =>
    options.length > 0 && (
      <fieldset className={cn("flex flex-col", block)}>
        <legend className="float-left mb-1 font-medium">{title}</legend>
        <div
          className={cn(
            "clear-both flex w-full",
            look === "chips" ? "flex-wrap gap-2 pt-1" : "flex-col",
          )}
        >
          {options.map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center text-sm",
                look === "chips"
                  ? // a pill that fills with the dealer's colour when picked
                    "gap-2 rounded-full border px-4 has-checked:border-brand has-checked:bg-brand has-checked:font-semibold has-checked:text-brand-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
                  : "gap-3",
              )}
            >
              <input
                type="checkbox"
                className={look === "chips" ? "sr-only" : "size-5"}
                checked={local[key].includes(option.value)}
                onChange={() => toggle(key, option.value)}
              />
              <span className={look === "chips" ? undefined : "flex-1"}>
                {display(option.value)}
              </span>
              <span
                className={
                  look === "chips" ? "opacity-70" : "text-muted-foreground"
                }
              >
                {option.count}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );

  const numberField = (key: NumberKey, label: string) => (
    <label className="flex flex-1 flex-col gap-1 text-sm">
      {label}
      <Input
        name={key}
        inputMode="numeric"
        value={numbers[key]}
        onChange={(event) =>
          setNumbers((current) => ({ ...current, [key]: event.target.value }))
        }
        className="h-11"
      />
    </label>
  );

  const oneMake = local.make.length === 1 ? local.make[0] : null;
  // one list with the models of every picked make
  const modelMakes = new Map<string, string>();
  const modelOptions: FacetOption[] = [];
  for (const make of facets.makes) {
    if (!local.make.includes(make.value)) continue;
    for (const option of facets.modelsByMake[make.value] ?? []) {
      if (modelMakes.has(option.value)) continue;
      modelMakes.set(option.value, `${make.value} ${option.value}`);
      modelOptions.push(option);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 px-4 md:hidden"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal aria-hidden className="size-4" />
        Filters{active > 0 ? ` (${active})` : ""}
      </Button>

      <aside
        aria-label="Filters"
        className={cn(
          "bg-background md:static md:block md:shrink-0 md:overflow-visible md:p-0",
          place === "top" ? "md:w-full" : "md:w-64",
          look === "card" &&
            "md:self-start md:rounded-xl md:border md:bg-card md:p-4 md:shadow-sm",
          open ? "fixed inset-0 z-40 overflow-y-auto p-4" : "hidden",
        )}
      >
        <div className="flex items-center justify-between pb-2">
          <p className="text-lg font-semibold">Filters</p>
          <div className="flex items-center gap-2">
            {active > 0 && (
              <Link
                prefetch={false}
                href={basePath}
                scroll={false}
                className="flex min-h-11 items-center text-sm underline"
              >
                Clear filters
              </Link>
            )}
            <Button
              type="button"
              variant="ghost"
              className="size-11 md:hidden"
              aria-label="Close filters"
              onClick={() => setOpen(false)}
            >
              <X aria-hidden />
            </Button>
          </div>
        </div>

        <div
          className={cn(
            // across the top: the blocks sit side by side
            place === "top" &&
              "md:grid md:grid-cols-2 md:items-start md:gap-x-6 lg:grid-cols-4",
          )}
        >
          {group("make", "Make", facets.makes)}
          {group("model", "Model", modelOptions, (model) =>
            // with several makes picked, say which make each model belongs to
            oneMake ? model : (modelMakes.get(model) ?? model),
          )}
          {group("body", "Body type", facets.bodies, labelFor)}

          <form
            className={cn("flex flex-col gap-3", block)}
            onSubmit={(event) => {
              event.preventDefault();
              applyNumbers();
            }}
          >
            <div className="flex gap-2">
              {numberField("priceMin", "Min price ($)")}
              {numberField("priceMax", "Max price ($)")}
            </div>
            <div className="flex gap-2">
              {numberField("yearMin", "Min year")}
              {numberField("yearMax", "Max year")}
            </div>
            {numberField("kmMax", "Max km")}
            <Button type="submit" variant="outline" className="h-11">
              Apply
            </Button>
          </form>

          {group(
            "transmission",
            "Transmission",
            facets.transmissions,
            labelFor,
          )}
          {group("fuel", "Fuel type", facets.fuels, labelFor)}
          {group("color", "Colour", facets.colors)}
        </div>

        <Button
          type="button"
          className="btn-primary mt-3 h-11 w-full bg-brand text-brand-foreground md:hidden"
          onClick={() => {
            applyNumbers();
            setOpen(false);
          }}
        >
          Show results
        </Button>
      </aside>
    </>
  );
}
