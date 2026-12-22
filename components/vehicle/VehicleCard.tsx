import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { DealerPublic, VehicleCardData } from "@/lib/db/models";
import { formatKm } from "@/lib/inventory/format";
import { financingHref, vehicleTitle } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import { PriceBlock } from "./PriceBlock";
import { StatusBadge } from "./StatusBadge";
import { VehicleTags } from "./VehicleTags";

const CARD_STYLES: Record<DealerPublic["theme"]["cardStyle"], string> = {
  outline: "border bg-card",
  shadow:
    "bg-card shadow-md ring-1 ring-foreground/5 transition-shadow hover:shadow-xl",
  flat: "bg-muted",
};

const RATIOS: Record<DealerPublic["theme"]["cardRatio"], string> = {
  "4:3": "aspect-[4/3]",
  "16:9": "aspect-video",
  "1:1": "aspect-square",
};

type Props = {
  vehicle: VehicleCardData;
  dealer: DealerPublic;
  // h2 on a list page, h3 under a section heading
  headingLevel?: 2 | 3;
};

// one car in a list; the dealer's theme picks the surface and the layout
export function VehicleCard({ vehicle, dealer, headingLevel = 3 }: Props) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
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
  const layout = dealer.theme.cardLayout;
  const overlay = layout === "overlay";
  const list = layout === "list";
  // the compact and photo-led cards keep one button
  const allButtons = layout === "standard" || list;

  const heading = (
    <Heading
      className={cn(
        "leading-snug font-semibold",
        layout === "compact" ? "text-base" : "text-lg",
        overlay && "text-xl",
      )}
    >
      <Link
        prefetch={false}
        href={href}
        className="pointer-events-auto hover:underline"
      >
        {title}
      </Link>
    </Heading>
  );

  return (
    <article
      className={cn(
        "flex overflow-hidden rounded-lg",
        list ? "flex-col sm:flex-row" : "flex-col",
        CARD_STYLES[dealer.theme.cardStyle],
      )}
    >
      <div className={cn("relative", list && "sm:w-2/5 sm:shrink-0")}>
        {!available && (
          <span className="absolute top-2 left-2 z-10">
            <StatusBadge status={vehicle.status} />
          </span>
        )}
        <Link
          prefetch={false}
          href={href}
          className={cn("block", list && "sm:h-full")}
          tabIndex={-1}
          aria-hidden
        >
          {vehicle.cover ? (
            <img
              src={vehicle.cover.thumbUrl}
              alt=""
              width={480}
              height={360}
              loading="lazy"
              className={cn(
                "w-full object-cover",
                RATIOS[dealer.theme.cardRatio],
                list && "sm:aspect-auto sm:h-full",
              )}
            />
          ) : (
            <span
              className={cn(
                "flex w-full items-center justify-center bg-muted text-sm text-muted-foreground brightness-95",
                RATIOS[dealer.theme.cardRatio],
                list && "sm:aspect-auto sm:h-full",
              )}
            >
              Photos coming soon
            </span>
          )}
        </Link>
        {overlay && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pt-14 text-white">
            {heading}
          </div>
        )}
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col",
          layout === "compact" ? "gap-2 p-3" : "gap-3 p-4",
        )}
      >
        {!overlay && heading}
        <VehicleTags tags={vehicle.tags} />
        {specs.length > 0 && (
          <p className="text-sm text-muted-foreground">{specs.join(" · ")}</p>
        )}
        <PriceBlock vehicle={vehicle} dealer={dealer} size="card" />

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Link
            prefetch={false}
            href={href}
            className={cn(
              buttonVariants(),
              "btn-primary h-11 flex-1 bg-brand px-4 text-brand-foreground hover:bg-brand/90",
            )}
          >
            View details
          </Link>
          {allButtons && available && dealer.features.testDrive && (
            <Link
              prefetch={false}
              href={`/book-a-test-drive?vehicle=${vehicle.slug}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "btn-plain h-11 flex-1 px-4",
              )}
            >
              Book a test drive
            </Link>
          )}
          {allButtons && available && dealer.features.financing && (
            <a
              href={financing}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "btn-plain h-11 flex-1 px-4",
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
