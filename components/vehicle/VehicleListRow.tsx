import { Camera } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { DealerPublic, VehicleCardData } from "@/lib/db/models";
import { formatKm } from "@/lib/inventory/format";
import { financingHref, vehicleTitle } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import { PriceBlock } from "./PriceBlock";
import { StatusBadge } from "./StatusBadge";

const fuelEconomy = (vehicle: VehicleCardData) =>
  vehicle.fuelCityL100km !== null || vehicle.fuelHwyL100km !== null
    ? [
        vehicle.fuelCityL100km !== null &&
          `City ${vehicle.fuelCityL100km} L/100 km`,
        vehicle.fuelHwyL100km !== null &&
          `Hwy ${vehicle.fuelHwyL100km} L/100 km`,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

// One car as a wide row for the inventory list view (SPEC 27.2): the photo,
// a spec table, the price and three buttons.
export function VehicleListRow({
  vehicle,
  dealer,
  historyBadge,
}: {
  vehicle: VehicleCardData;
  dealer: DealerPublic;
  // the dealer's history report logo, when they have one
  historyBadge: string | null;
}) {
  const title = vehicleTitle(vehicle);
  const href = `/inventory/${vehicle.slug}`;
  const available = vehicle.status === "available";
  const financing = financingHref(dealer);
  const rows = [
    ["Engine", vehicle.engine],
    ["Transmission", vehicle.transmission && labelFor(vehicle.transmission)],
    ["Drivetrain", vehicle.drivetrain && labelFor(vehicle.drivetrain)],
    ["Exterior", vehicle.exteriorColor && labelFor(vehicle.exteriorColor)],
    ["Interior", vehicle.interiorColor && labelFor(vehicle.interiorColor)],
    ["Odometer", vehicle.odometerKm !== null && formatKm(vehicle.odometerKm)],
    ["Fuel economy", fuelEconomy(vehicle)],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const button = cn(
    buttonVariants({ size: "sm" }),
    "btn-primary h-11 bg-brand px-4 text-xs font-semibold tracking-wide text-brand-foreground uppercase hover:bg-brand/90",
  );

  return (
    <article
      data-list-row
      className="flex flex-col gap-4 rounded-lg bg-card p-3 text-card-foreground md:flex-row"
    >
      <Link
        prefetch={false}
        href={href}
        tabIndex={-1}
        aria-hidden
        className="relative block shrink-0 md:w-80"
      >
        {vehicle.cover ? (
          <img
            src={vehicle.cover.thumbUrl}
            alt=""
            width={vehicle.cover.width}
            height={vehicle.cover.height}
            loading="lazy"
            className="aspect-[4/3] w-full rounded object-cover"
          />
        ) : (
          <span className="flex aspect-[4/3] w-full items-center justify-center rounded bg-muted text-sm text-muted-foreground">
            Photos coming soon
          </span>
        )}
        <span className="absolute top-2 left-2 flex items-center gap-1 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
          <Camera aria-hidden className="size-3.5" />
          {vehicle.photoCount}
        </span>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-xl font-semibold text-brand">
              <Link prefetch={false} href={href} className="hover:underline">
                {title}
              </Link>
            </h2>
            {!available && <StatusBadge status={vehicle.status} />}
            <p className="text-xs text-muted-foreground">
              {vehicle.vin && <>VIN {vehicle.vin} · </>}Stock{" "}
              {vehicle.stockNumber}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          {rows.length > 0 && (
            <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}:</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="flex flex-col items-start gap-2 lg:w-52 lg:items-end lg:text-right">
            <PriceBlock vehicle={vehicle} dealer={dealer} size="card" />
            {historyBadge &&
              (vehicle.status !== "sold" &&
              vehicle.historyReportUrl?.startsWith("https://") ? (
                <a
                  href={vehicle.historyReportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-md"
                >
                  <img
                    src={historyBadge}
                    alt="View the vehicle history report"
                    width={120}
                    height={40}
                    loading="lazy"
                    className="h-8 w-auto"
                  />
                </a>
              ) : (
                <img
                  src={historyBadge}
                  alt="Vehicle history report available"
                  width={120}
                  height={40}
                  loading="lazy"
                  className="h-8 w-auto"
                />
              ))}
          </div>
        </div>

        <div className="mt-auto flex flex-wrap justify-end gap-2">
          <Link prefetch={false} href={href} className={button}>
            View details
          </Link>
          {available && dealer.features.testDrive && (
            <Link
              prefetch={false}
              href={`/book-a-test-drive?vehicle=${vehicle.slug}`}
              className={button}
            >
              Book a test drive
            </Link>
          )}
          {available && dealer.features.financing && (
            <a
              href={financing}
              className={button}
              {...(financing.startsWith("https://")
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              Apply for financing
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
