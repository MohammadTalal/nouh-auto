import { Car, SearchX } from "lucide-react";
import { AdminStatusBadge, EmptyState } from "@/components/admin/AdminParts";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import type {
  AdminVehicleFilters,
  AdminVehicleListItem,
} from "@/lib/db/admin-vehicles";
import { formatPrice } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import { VEHICLE_STATUSES } from "@/lib/validation/constants";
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
        {/* the status chips below set this; Apply keeps it */}
        {filters.status && (
          <input type="hidden" name="status" value={filters.status} />
        )}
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

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {[undefined, ...VEHICLE_STATUSES].map((status) => {
          const active = filters.status === status;
          const query = new URLSearchParams();
          if (filters.q) query.set("q", filters.q);
          if (status) query.set("status", status);
          if (filters.sort) query.set("sort", filters.sort);
          const href = `/admin/inventory${query.size ? `?${query}` : ""}`;
          return (
            <Link
              key={status ?? "all"}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-full ring-offset-2 ring-offset-background",
                active && "ring-2 ring-foreground",
              )}
            >
              {status ? (
                <AdminStatusBadge status={status} />
              ) : (
                <span className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold">
                  All statuses
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <EmptyState
          icon={filtered ? SearchX : Car}
          title={filtered ? "No cars match your search." : "No cars yet."}
        >
          {filtered ? (
            <Link href="/admin/inventory" className="underline">
              Clear the search
            </Link>
          ) : (
            "Add your first car to get started."
          )}
        </EmptyState>
      ) : (
        <div className="relative overflow-x-auto rounded-lg border">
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
                    <AdminStatusBadge status={row.status} />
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
