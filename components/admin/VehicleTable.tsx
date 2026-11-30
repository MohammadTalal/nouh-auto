import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/vehicle/StatusBadge";
import type { ActionResult } from "@/lib/action-result";
import type {
  AdminVehicleFilters,
  AdminVehicleListItem,
} from "@/lib/db/admin-vehicles";
import { formatPrice } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import { labelFor, VEHICLE_STATUSES } from "@/lib/validation/constants";
import { QuickStatusButton } from "./QuickStatusButton";

type Props = {
  rows: AdminVehicleListItem[];
  filters: AdminVehicleFilters;
  setStatus: (
    vehicleId: string,
    status: string,
  ) => Promise<ActionResult<{ noPhotos: boolean }>>;
};

const SORTS = [
  ["newest", "Newest first"],
  ["oldest", "Longest in stock"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["year_desc", "Year: newest"],
] as const;

const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

function priceText(row: AdminVehicleListItem) {
  if (row.callForPrice || row.priceCents === null) return "Call for price";
  return formatPrice(row.specialPriceCents ?? row.priceCents);
}

export function VehicleTable({ rows, filters, setStatus }: Props) {
  const filtered = Boolean(filters.q || filters.status);

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-wrap gap-2" role="search">
        <label className="sr-only" htmlFor="q">
          Search cars
        </label>
        <Input
          id="q"
          name="q"
          type="search"
          placeholder="Search make, model, stock number or VIN"
          defaultValue={filters.q ?? ""}
          className="h-11 min-w-0 flex-1 basis-60"
        />
        <label className="sr-only" htmlFor="status">
          Status
        </label>
        <select
          id="status"
          name="status"
          defaultValue={filters.status ?? ""}
          className={selectClass}
        >
          <option value="">All statuses</option>
          {VEHICLE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {labelFor(status)}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="sort">
          Sort
        </label>
        <select
          id="sort"
          name="sort"
          defaultValue={filters.sort ?? "newest"}
          className={selectClass}
        >
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
        >
          Apply
        </button>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="font-medium">
            {filtered ? "No cars match your search." : "No cars yet."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? (
              <Link href="/admin/inventory" className="underline">
                Clear the search
              </Link>
            ) : (
              "Add your first car to get started."
            )}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Car</th>
                <th className="hidden p-3 font-medium sm:table-cell">
                  Stock #
                </th>
                <th className="p-3 font-medium">Price</th>
                <th className="p-3 font-medium">Status</th>
                <th className="hidden p-3 font-medium lg:table-cell">
                  Days in stock
                </th>
                <th className="hidden p-3 font-medium lg:table-cell">
                  Views (30 days)
                </th>
                <th className="p-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t align-middle">
                  <td className="p-3">
                    <Link
                      href={`/admin/inventory/${row.id}`}
                      className="flex min-h-11 items-center gap-3 font-medium hover:underline"
                    >
                      {row.thumbUrl ? (
                        <img
                          src={row.thumbUrl}
                          alt=""
                          width={64}
                          height={48}
                          loading="lazy"
                          className="h-12 w-16 shrink-0 rounded object-cover"
                        />
                      ) : (
                        <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded bg-muted text-[10px] text-muted-foreground">
                          No photo
                        </span>
                      )}
                      {row.title}
                    </Link>
                  </td>
                  <td className="hidden p-3 sm:table-cell">
                    {row.stockNumber}
                  </td>
                  <td className="p-3 whitespace-nowrap">{priceText(row)}</td>
                  <td className="p-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="hidden p-3 lg:table-cell">
                    {row.daysInStock}
                  </td>
                  <td className="hidden p-3 lg:table-cell">
                    {row.views30Days}
                  </td>
                  <td className="p-3 text-right">
                    <QuickStatusButton
                      vehicleId={row.id}
                      status={row.status}
                      setStatus={setStatus}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
