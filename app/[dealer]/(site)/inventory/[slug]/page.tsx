import { isDealerAssetPath } from "@/lib/storage/paths";
import { publicFileUrl } from "@/lib/storage/urls";
import { MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadForm } from "@/components/forms/LeadForm";
import { PaymentCalculator } from "@/components/forms/PaymentCalculator";
import { buttonVariants } from "@/components/ui/button";
import { PriceBlock } from "@/components/vehicle/PriceBlock";
import { StatusBadge } from "@/components/vehicle/StatusBadge";
import { VehicleDisclosures } from "@/components/vehicle/VehicleDisclosures";
import { VehicleDocuments } from "@/components/vehicle/VehicleDocuments";
import { VehicleTags } from "@/components/vehicle/VehicleTags";
import { VehicleCard } from "@/components/vehicle/VehicleCard";
import { VehicleGallery } from "@/components/vehicle/VehicleGallery";
import { VehicleSpecTiles } from "@/components/vehicle/VehicleSpecTiles";
import { VehicleSpecs } from "@/components/vehicle/VehicleSpecs";
import { BUILD_PLACEHOLDER_SLUG, getDealerBySlug } from "@/lib/db/dealers";
import { getVehicleBySlug, listSimilarVehicles } from "@/lib/db/vehicles";
import { formatKm, formatPrice, telHref } from "@/lib/inventory/format";
import { carLd } from "@/lib/seo/jsonld";
import { inCity } from "@/lib/seo/meta";
import { JsonLd } from "@/components/site/JsonLd";
import { ViewCounter } from "@/components/vehicle/ViewCounter";
import { siteMetadata } from "../../_shared/metadata";
import { financingHref, vehicleTitle } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";
import { submitLeadAction } from "../../lead-action";

const brandButton = cn(
  buttonVariants(),
  "btn-primary h-12 bg-brand px-5 text-base text-brand-foreground hover:bg-brand/90",
);
const plainButton = cn(
  buttonVariants({ variant: "outline" }),
  "btn-plain",
  "h-12 px-5 text-base",
);

// the whole page is rendered on the server and cached per car (complete HTML, real 404s)
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return [{ slug: BUILD_PLACEHOLDER_SLUG }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[dealer]/inventory/[slug]">) {
  const { dealer: dealerSlug, slug } = await params;
  return siteMetadata(dealerSlug, async (dealer) => {
    const vehicle = await getVehicleBySlug(dealer.id, slug);
    if (!vehicle) return null;
    const title = vehicleTitle(vehicle);
    const sold = vehicle.status === "sold";
    const price = vehicle.specialPriceCents ?? vehicle.priceCents;
    const facts = [
      vehicle.odometerKm === null ? null : formatKm(vehicle.odometerKm),
      sold || vehicle.callForPrice || price === null
        ? null
        : formatPrice(price),
    ].filter(Boolean);
    return {
      title: `${sold ? "Sold: " : ""}${title} for sale${inCity(dealer)} | ${dealer.name}`,
      description: `${title}${facts.length > 0 ? `, ${facts.join(", ")}` : ""}. ${sold ? "Sold by" : "For sale at"} ${dealer.name}${inCity(dealer)}.`,
      path: `/inventory/${vehicle.slug}`,
      image: vehicle.cover?.fullUrl,
    };
  });
}
export default async function VehiclePage({
  params,
}: PageProps<"/[dealer]/inventory/[slug]">) {
  const { dealer: dealerSlug, slug } = await params;
  const dealer = await getDealerBySlug(dealerSlug);
  if (!dealer) notFound();
  const vehicle = await getVehicleBySlug(dealer.id, slug);
  if (!vehicle) notFound();

  const title = vehicleTitle(vehicle);
  const sold = vehicle.status === "sold";
  // the dealer's own badge for their history report provider, if they uploaded one
  const badgePath = dealer.theme.historyBadge;
  const historyBadge =
    badgePath && isDealerAssetPath(badgePath, dealer.id, "badge")
      ? publicFileUrl("dealer-assets", badgePath)
      : null;
  const available = vehicle.status === "available";
  const price = vehicle.callForPrice
    ? null
    : (vehicle.specialPriceCents ?? vehicle.priceCents);
  const similar = await listSimilarVehicles(
    dealer.id,
    vehicle.id,
    vehicle.bodyType,
    price,
  );
  const financing = financingHref(dealer);
  const askHref = sold ? "/contact" : "#ask";

  // the Classic car page (SPEC 27.1): photo grid, detail tiles, price box
  const classic = dealer.theme.carPageLayout === "classic";
  const historyLink = !sold &&
    vehicle.historyReportUrl?.startsWith("https://") && (
      <a
        href={vehicle.historyReportUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={
          historyBadge
            ? "flex min-h-11 items-center self-start rounded-md"
            : cn(plainButton, "self-start")
        }
      >
        {historyBadge ? (
          <img
            src={historyBadge}
            alt="View the vehicle history report"
            width={200}
            height={64}
            className="h-12 w-auto max-w-56 object-contain"
          />
        ) : (
          "View the vehicle history report"
        )}
      </a>
    );
  const outlined = cn(
    buttonVariants({ variant: "outline" }),
    "h-12 w-full border-2 border-foreground bg-transparent text-base font-semibold",
  );
  const classicTop = (
    <>
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold">{title}</h1>
              {!available && <StatusBadge status={vehicle.status} />}
            </div>
            <VehicleTags tags={vehicle.tags} />
            <p className="text-sm text-muted-foreground">
              {vehicle.vin && <>VIN {vehicle.vin} · </>}Stock{" "}
              {vehicle.stockNumber}
            </p>
            {historyLink}
            {!sold && (
              <VehicleDocuments
                vehicle={vehicle}
                linkClass={cn(plainButton, "self-start")}
              />
            )}
          </div>
          <section className="flex flex-col gap-3 border-t pt-6">
            <h2 className="text-xl font-semibold">About this vehicle</h2>
            <VehicleSpecTiles vehicle={vehicle} />
          </section>
          {vehicle.description && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold">Vehicle description</h2>
              <p className="whitespace-pre-line">{vehicle.description}</p>
            </section>
          )}
          <div className="flex flex-col gap-2">
            {vehicle.features.length > 0 && (
              <details className="group rounded-md bg-muted">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium [&::-webkit-details-marker]:hidden">
                  Features
                  <span aria-hidden className="text-xl group-open:rotate-45">
                    +
                  </span>
                </summary>
                <ul className="grid list-inside list-disc gap-x-8 gap-y-1 px-4 pb-4 sm:grid-cols-2">
                  {vehicle.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </details>
            )}
            <details className="group rounded-md bg-muted">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium [&::-webkit-details-marker]:hidden">
                Technical specifications
                <span aria-hidden className="text-xl group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="px-4 pb-4">
                <VehicleSpecs vehicle={vehicle} />
              </div>
            </details>
          </div>
          {!sold && vehicle.disclosures && (
            <p className="text-sm whitespace-pre-line text-muted-foreground italic">
              {vehicle.disclosures}
            </p>
          )}
          {!sold && <VehicleDisclosures vehicle={vehicle} />}
        </div>

        {/* the price box uses the site's card colour */}
        <aside
          aria-label="Price"
          className="flex flex-col gap-3 rounded-md border bg-card p-6 text-card-foreground shadow-lg lg:sticky lg:top-24"
        >
          <div className="text-center">
            <PriceBlock vehicle={vehicle} dealer={dealer} size="page" />
          </div>
          {!sold && price !== null && dealer.features.calculator && (
            <a
              href="#calculator"
              className="flex min-h-11 items-center text-sm font-semibold text-[color:var(--heading-accent,var(--brand))] hover:underline"
            >
              Estimate your payments ›
            </a>
          )}
          <Link
            prefetch={false}
            href={askHref}
            className={cn(brandButton, "w-full")}
          >
            {sold ? "Contact us" : "Request information"}
          </Link>
          {available && dealer.features.testDrive && (
            <Link
              prefetch={false}
              href={`/book-a-test-drive?vehicle=${vehicle.slug}`}
              className={outlined}
            >
              Book a test drive
            </Link>
          )}
          {!sold && dealer.features.financing && (
            <a
              href={financing}
              className={outlined}
              {...(financing.startsWith("https://")
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              Apply for financing
            </a>
          )}
          {dealer.phone && (
            <a href={telHref(dealer.phone)} className={outlined}>
              Call {dealer.phone}
            </a>
          )}
          {sold && (
            <p className="text-sm text-muted-foreground">
              This car has been sold. See similar cars below.
            </p>
          )}
        </aside>
      </div>
    </>
  );

  return (
    <main className="flex flex-col pb-24 md:pb-6">
      {/* the Classic photo grid runs the full width of the screen */}
      {classic && (
        <VehicleGallery photos={vehicle.photos} title={title} mosaic />
      )}
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6">
        <JsonLd data={carLd(dealer, vehicle)} />
        <ViewCounter vehicleId={vehicle.id} />
        <Link prefetch={false} href="/inventory" className="text-sm underline">
          Back to inventory
        </Link>

        {classic ? (
          classicTop
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
              <VehicleGallery photos={vehicle.photos} title={title} />

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-semibold sm:text-3xl">
                    {title}
                  </h1>
                  {!available && <StatusBadge status={vehicle.status} />}
                </div>
                <VehicleTags tags={vehicle.tags} />

                <PriceBlock vehicle={vehicle} dealer={dealer} size="page" />
                {!sold && vehicle.disclosures && (
                  <p className="rounded-md bg-muted p-3 text-sm whitespace-pre-line">
                    {vehicle.disclosures}
                  </p>
                )}

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Link prefetch={false} href={askHref} className={brandButton}>
                    {sold ? "Contact us" : "Ask a question"}
                  </Link>
                  {available && dealer.features.testDrive && (
                    <Link
                      prefetch={false}
                      href={`/book-a-test-drive?vehicle=${vehicle.slug}`}
                      className={plainButton}
                    >
                      Book a test drive
                    </Link>
                  )}
                  {dealer.phone && (
                    <a href={telHref(dealer.phone)} className={plainButton}>
                      Call {dealer.phone}
                    </a>
                  )}
                  {!sold && dealer.features.financing && (
                    <a
                      href={financing}
                      className={plainButton}
                      {...(financing.startsWith("https://")
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                    >
                      Apply for financing
                    </a>
                  )}
                </div>
                {/* the history report, right under the buttons beside the price */}
                {!sold && vehicle.historyReportUrl?.startsWith("https://") && (
                  <a
                    href={vehicle.historyReportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      historyBadge
                        ? "flex min-h-11 items-center self-start rounded-md"
                        : cn(plainButton, "self-start")
                    }
                  >
                    {historyBadge ? (
                      // the dealer's own badge for their history report provider
                      <img
                        src={historyBadge}
                        alt="View the vehicle history report"
                        width={200}
                        height={64}
                        className="h-14 w-auto max-w-56 object-contain"
                      />
                    ) : (
                      "View the vehicle history report"
                    )}
                  </a>
                )}
                {!sold && (
                  <VehicleDocuments
                    vehicle={vehicle}
                    linkClass={cn(plainButton, "self-start")}
                  />
                )}
                {!sold && <VehicleDisclosures vehicle={vehicle} />}
                {sold && (
                  <p className="text-sm text-muted-foreground">
                    This car has been sold. See similar cars below.
                  </p>
                )}
              </div>
            </div>

            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold">Details</h2>
              <VehicleSpecs vehicle={vehicle} />
            </section>

            {vehicle.description && (
              <section className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold">Description</h2>
                <p className="max-w-3xl whitespace-pre-line">
                  {vehicle.description}
                </p>
              </section>
            )}

            {vehicle.features.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold">Features</h2>
                <ul className="grid list-inside list-disc gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                  {vehicle.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {!sold && (
          <section id="ask" className="flex scroll-mt-24 flex-col gap-3">
            <h2 className="text-xl font-semibold">Ask about this car</h2>
            <div className="max-w-2xl">
              <LeadForm
                mode="vehicle_inquiry"
                dealer={{ name: dealer.name }}
                vehicle={{ id: vehicle.id, title }}
                action={submitLeadAction}
              />
            </div>
          </section>
        )}

        {!sold && price !== null && dealer.features.calculator && (
          <section id="calculator" className="flex scroll-mt-24 flex-col gap-3">
            <h2 className="text-xl font-semibold">Payment calculator</h2>
            <PaymentCalculator
              defaults={{
                priceCents: price,
                taxRateBps: dealer.taxRateBps,
                annualRateBps: dealer.defaultInterestRateBps,
                termMonths: dealer.defaultTermMonths,
              }}
            />
          </section>
        )}

        {similar.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Similar cars</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((car) => (
                <li key={car.id} className="flex [&>article]:flex-1">
                  <VehicleCard vehicle={car} dealer={dealer} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* sticky Call and Message buttons on phones (SPEC 20) */}
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t bg-background p-2 md:hidden">
          {dealer.phone && (
            <a
              href={telHref(dealer.phone)}
              className={cn(plainButton, "flex-1")}
            >
              <Phone aria-hidden className="size-4" />
              Call
            </a>
          )}
          <Link
            prefetch={false}
            href={askHref}
            className={cn(brandButton, "flex-1")}
          >
            <MessageCircle aria-hidden className="size-4" />
            Message
          </Link>
        </div>
      </div>
    </main>
  );
}
