import Link from "next/link";
import { notFound } from "next/navigation";
import { FilterPanel } from "@/components/inventory/FilterPanel";
import { Pagination } from "@/components/inventory/Pagination";
import { SortSelect } from "@/components/inventory/SortSelect";
import { VehicleCard } from "@/components/vehicle/VehicleCard";
import { getDealerBySlug } from "@/lib/db/dealers";
import { carGridClass } from "@/lib/theme/layout";
import { cn } from "@/lib/utils";
import { getFacets, listVehicles } from "@/lib/db/vehicles";
import { dealerOrigin } from "@/lib/seo/meta";
import {
  canonicalInventoryPath,
  countActiveFilters,
  inventoryHref,
  PAGE_SIZE,
  parseFilters,
  SORTS,
  type PublicStatus,
} from "@/lib/inventory/filters";

type Query = Record<string, string | string[] | undefined>;

type Props = {
  params: Promise<{ dealer: string }>;
  // null renders the unfiltered first page, which can be prerendered and cached
  query: Promise<Query> | null;
  status: PublicStatus;
  basePath: string;
  title: string;
  emptyText: string;
};

const SORT_LABELS: Record<(typeof SORTS)[number], string> = {
  newest: "Newest first",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  year_desc: "Year: newest",
  km_asc: "Lowest km",
};

// shared by /inventory, /sold and /coming-soon: same parts, different status
export async function InventoryListing({
  params,
  query,
  status,
  basePath,
  title,
  emptyText,
}: Props) {
  const { dealer: slug } = await params;
  const dealer = await getDealerBySlug(slug);
  if (!dealer) notFound();
  const searchParams = query ? await query : {};
  if (status === "sold" && !dealer.features.sold) notFound();
  if (status === "coming_soon" && !dealer.features.comingSoon) notFound();

  const filters = parseFilters(searchParams);
  const [{ items, total }, facets] = await Promise.all([
    listVehicles(dealer.id, status, filters),
    getFacets(dealer.id, status),
  ]);
  const filtered = countActiveFilters(filters) > 0;
  const origin = dealerOrigin(dealer);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6">
      {/* the canonical link depends on the URL's filters, so it is printed here (SPEC 16) */}
      {query && origin && (
        <link
          rel="canonical"
          href={origin + canonicalInventoryPath(basePath, filters)}
        />
      )}
      <h1 className="text-2xl font-semibold">{title}</h1>

      {facets.total === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <div
          className={cn(
            "flex flex-col gap-4 md:gap-8",
            dealer.theme.filterPlace === "left" && "md:flex-row",
            dealer.theme.filterPlace === "right" && "md:flex-row-reverse",
          )}
        >
          <FilterPanel
            facets={facets}
            value={filters}
            basePath={basePath}
            look={
              dealer.theme.filterStyle === "dropdowns"
                ? "list"
                : dealer.theme.filterStyle
            }
            place={dealer.theme.filterPlace}
          />

          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm text-muted-foreground">
                {total} {total === 1 ? "car" : "cars"}
              </p>
              <SortSelect
                value={filters.sort}
                options={SORTS.map((sort) => ({
                  value: sort,
                  label:
                    sort === "newest" && status === "sold"
                      ? "Recently sold"
                      : SORT_LABELS[sort],
                  href: inventoryHref(basePath, { ...filters, sort, page: 1 }),
                }))}
              />
            </div>

            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed p-10 text-center">
                <p className="font-medium">
                  {filtered
                    ? "No cars match these filters."
                    : "There are no cars on this page."}
                </p>
                <Link
                  prefetch={false}
                  href={basePath}
                  className="mt-2 inline-flex min-h-11 items-center underline"
                >
                  {filtered ? "Clear filters" : "Back to the first page"}
                </Link>
              </div>
            ) : (
              <ul
                className={cn(
                  "grid gap-4",
                  carGridClass(dealer.theme, "narrow"),
                )}
              >
                {items.map((vehicle) => (
                  <li key={vehicle.id} className="flex">
                    <div className="flex w-full flex-col [&>article]:flex-1">
                      <VehicleCard
                        vehicle={vehicle}
                        dealer={dealer}
                        headingLevel={2}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Pagination
              page={filters.page}
              pageSize={PAGE_SIZE}
              total={total}
              hrefFor={(page) => inventoryHref(basePath, { ...filters, page })}
            />
          </div>
        </div>
      )}
    </main>
  );
}
