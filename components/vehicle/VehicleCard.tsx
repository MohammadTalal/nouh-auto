import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { DealerPublic, VehicleCardData } from "@/lib/db/models";
import { formatKm } from "@/lib/inventory/format";
import { financingHref, vehicleTitle } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import { PriceBlock } from "./PriceBlock";
import { StatusBadge } from "./StatusBadge";

type Props = { vehicle: VehicleCardData; dealer: DealerPublic };

export function VehicleCard({ vehicle, dealer }: Props) {
  const title = vehicleTitle(vehicle);
  const href = `/inventory/${vehicle.slug}`;
  const specs = [
    vehicle.odometerKm !== null ? formatKm(vehicle.odometerKm) : null,
    vehicle.transmission ? labelFor(vehicle.transmission) : null,
    vehicle.drivetrain ? labelFor(vehicle.drivetrain) : null,
    vehicle.fuelType ? labelFor(vehicle.fuelType) : null,
  ].filter(Boolean);
  const available = vehicle.status === "available";
  const financing = financingHref(dealer);

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border bg-card">
      <div className="relative">
        {!available && (
          <span className="absolute top-2 left-2 z-10">
            <StatusBadge status={vehicle.status} />
          </span>
        )}
        <Link href={href} className="block" tabIndex={-1} aria-hidden>
          {vehicle.cover ? (
            <img
              src={vehicle.cover.thumbUrl}
              alt=""
              width={480}
              height={360}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <span className="flex aspect-[4/3] w-full items-center justify-center bg-muted text-sm text-muted-foreground">
              Photos coming soon
            </span>
          )}
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-lg leading-snug font-semibold">
          <Link href={href} className="hover:underline">
            {title}
          </Link>
        </h3>
        {specs.length > 0 && (
          <p className="text-sm text-muted-foreground">{specs.join(" · ")}</p>
        )}
        <PriceBlock vehicle={vehicle} dealer={dealer} size="card" />

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Link
            href={href}
            className={cn(
              buttonVariants(),
              "h-11 flex-1 bg-brand px-4 text-brand-foreground hover:bg-brand/90",
            )}
          >
            View details
          </Link>
          {available && dealer.features.testDrive && (
            <Link
              href={`/book-a-test-drive?vehicle=${vehicle.slug}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 flex-1 px-4",
              )}
            >
              Book a test drive
            </Link>
          )}
          {available && dealer.features.financing && (
            <a
              href={financing}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 flex-1 px-4",
              )}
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
