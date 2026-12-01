import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { DealerPublic, VehicleCardData } from "@/lib/db/models";
import { calculatePayments } from "@/lib/finance/payment";
import { formatPrice, telHref } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";

type Props = {
  vehicle: VehicleCardData;
  dealer: DealerPublic;
  size: "card" | "page";
};

// shows the price by the rules in SPEC 9.3
export function PriceBlock({ vehicle, dealer, size }: Props) {
  const big = size === "page";

  if (vehicle.status === "sold") {
    return (
      <p className={cn("font-semibold", big ? "text-3xl" : "text-xl")}>Sold</p>
    );
  }

  if (vehicle.callForPrice || vehicle.priceCents === null) {
    return dealer.phone ? (
      <a
        href={telHref(dealer.phone)}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "btn-plain",
          "h-11 self-start px-4",
        )}
      >
        Call for price
      </a>
    ) : (
      <p className="font-semibold">Call for price</p>
    );
  }

  const price = vehicle.specialPriceCents ?? vehicle.priceCents;
  const estimate = dealer.features.calculator
    ? calculatePayments({
        priceCents: price,
        tradeInCents: 0,
        loanOwedCents: 0,
        downPaymentCents: 0,
        termMonths: dealer.defaultTermMonths,
        taxRateBps: dealer.taxRateBps,
        annualRateBps: dealer.defaultInterestRateBps,
      }).biweeklyCents
    : null;

  return (
    <div className="flex flex-col gap-1">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className={cn("font-semibold", big ? "text-3xl" : "text-xl")}>
          {formatPrice(price)}
        </span>
        {vehicle.specialPriceCents !== null && (
          <>
            <s className="text-sm text-muted-foreground">
              <span className="sr-only">Regular price </span>
              {formatPrice(vehicle.priceCents)}
            </s>
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Save {formatPrice(vehicle.priceCents - vehicle.specialPriceCents)}
            </span>
          </>
        )}
      </p>
      <p className="text-xs text-muted-foreground">{dealer.priceDisclaimer}</p>
      {estimate !== null && estimate > 0 && (
        <Link
          prefetch={false}
          href={`/payment-calculator?price=${Math.round(price / 100)}`}
          className="text-sm underline"
        >
          Est. {formatPrice(estimate)} bi-weekly
        </Link>
      )}
    </div>
  );
}
