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
import { VehicleTags } from "@/components/vehicle/VehicleTags";
import { contractDate, localDateTime } from "@/lib/dates";
import { formatKm, formatPrice } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import { labelFor, VEHICLE_STATUSES } from "@/lib/validation/constants";
import { QuickStatusButton } from "./QuickStatusButton";

type Props = {
  rows: AdminVehicleListItem[];
  filters: AdminVehicleFilters;
  timeZone: string;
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
  return formatPrice(row.priceCents);
}

// green under 30 days, amber under 90, red after
function ageClass(days: number) {
  if (days < 30)
    return "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200";
  if (days < 90)
    return "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200";
  return "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200";
}

function Stamp({ iso, timeZone }: { iso: string; timeZone: string }) {
  const { date, time } = localDateTime(iso, timeZone);
  return (
    <span className="flex flex-col text-xs">
      <span>{date}</span>
      <span className="text-muted-foreground">{time}</span>
    </span>
  );
}

const COLUMNS = [
  "Car",
  "Days in stock",
  "Price",
  "Special price",
  "Ext. colour",
  "Odometer",
  "Featured",
  "Transmission",
  "Body type",
  "Type",
  "Status",
  "Views (30 days)",
  "Created",
  "Modified",
];

export function VehicleTable({ rows, filters, timeZone, setStatus }: Props) {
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
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} className="p-3 font-medium">
                    {column}
                  </th>
                ))}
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
                      className="group flex min-h-11 items-center gap-3"
                    >
                      <span className="relative shrink-0">
                        {row.thumbUrl ? (
                          <img
                            src={row.thumbUrl}
                            alt=""
                            width={64}
                            height={48}
                            loading="lazy"
                            className="h-12 w-16 rounded object-cover"
                          />
                        ) : (
                          <span className="flex h-12 w-16 items-center justify-center rounded bg-muted text-[10px] text-muted-foreground">
                            No photo
                          </span>
                        )}
                        {row.photoCount > 0 && (
                          <span className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[10px] leading-4 text-white">
                            {row.photoCount}
                            <span className="sr-only"> photos</span>
                          </span>
                        )}
                      </span>
                      <span className="flex flex-col">
                        <span className="font-medium group-hover:underline">
                          {row.title}
                        </span>
                        <VehicleTags tags={row.tags} className="my-0.5" />
                        <span className="text-xs text-muted-foreground">
                          {[row.vin, `Stock ${row.stockNumber}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="p-3">
                    <span className="flex flex-col items-start gap-1">
                      <span
                        className={cn(
                          "min-w-10 rounded px-2 py-0.5 text-center text-xs font-semibold",
                          ageClass(row.daysInStock),
                        )}
                      >
                        {row.daysInStock}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {contractDate(row.inStockOn)}
                      </span>
                    </span>
                  </td>
                  <td className="p-3">{priceText(row)}</td>
                  <td className="p-3">
                    {row.specialPriceCents === null || row.callForPrice
                      ? "—"
                      : formatPrice(row.specialPriceCents)}
                  </td>
                  <td className="p-3">{row.exteriorColor || "—"}</td>
                  <td className="p-3">
                    {row.odometerKm === null ? "—" : formatKm(row.odometerKm)}
                  </td>
                  <td className="p-3">{row.isFeatured ? "Yes" : "No"}</td>
                  <td className="p-3">
                    {row.transmission ? labelFor(row.transmission) : "—"}
                  </td>
                  <td className="p-3">
                    {row.bodyType ? labelFor(row.bodyType) : "—"}
                  </td>
                  <td className="p-3">
                    {row.condition === "new" ? "New" : "Used"}
                  </td>
                  <td className="p-3">
                    <AdminStatusBadge status={row.status} />
                  </td>
                  <td className="p-3">{row.views30Days}</td>
                  <td className="p-3">
                    <Stamp iso={row.createdAt} timeZone={timeZone} />
                  </td>
                  <td className="p-3">
                    <Stamp iso={row.updatedAt} timeZone={timeZone} />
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
