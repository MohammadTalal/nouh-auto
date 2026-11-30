import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { VehicleCard } from "@/components/vehicle/VehicleCard";
import type { Review } from "@/lib/db/content";
import type {
  DealerPublic,
  FacetOption,
  VehicleCardData,
} from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import { HoursTable } from "./HoursTable";
import { MapEmbed } from "./MapEmbed";
import { ReviewList } from "./ReviewList";

const brandButton = cn(
  buttonVariants(),
  "h-12 bg-brand px-6 text-base text-brand-foreground hover:bg-brand/90",
);
const plainButton = cn(
  buttonVariants({ variant: "outline" }),
  "h-12 bg-background px-6 text-base",
);
const section = "mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-10";
const heading = "text-2xl font-semibold";

export function HeroSection({ dealer }: { dealer: DealerPublic }) {
  const video = dealer.heroVideoUrl?.startsWith("https://")
    ? dealer.heroVideoUrl
    : null;
  const hasMedia = Boolean(video || dealer.heroImageUrl);

  return (
    <section className="relative flex min-h-[55vh] items-center overflow-hidden bg-muted">
      {video ? (
        <video
          src={video}
          poster={dealer.heroImageUrl ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        dealer.heroImageUrl && (
          <img
            src={dealer.heroImageUrl}
            alt=""
            width={1920}
            height={1080}
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover"
          />
        )
      )}
      {hasMedia && <div aria-hidden className="absolute inset-0 bg-black/45" />}
      <div
        className={cn(
          "relative mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-16",
          hasMedia && "text-white",
        )}
      >
        <h1 className="max-w-2xl text-4xl leading-tight font-semibold sm:text-5xl">
          {dealer.heroHeadline ?? dealer.name}
        </h1>
        {dealer.heroSubheadline && (
          <p className="max-w-xl text-lg">{dealer.heroSubheadline}</p>
        )}
        <div className="flex flex-wrap gap-3">
          <Link prefetch={false} href="/inventory" className={brandButton}>
            Browse inventory
          </Link>
          <Link
            prefetch={false}
            href="/contact"
            className={cn(plainButton, "text-foreground")}
          >
            Contact us
          </Link>
        </div>
      </div>
    </section>
  );
}

export function BodyStylesSection({ bodies }: { bodies: FacetOption[] }) {
  if (bodies.length === 0) return null;
  return (
    <section className={section}>
      <h2 className={heading}>Search by body style</h2>
      <ul className="flex flex-wrap gap-3">
        {bodies.map((body) => (
          <li key={body.value}>
            <Link
              prefetch={false}
              href={`/inventory?body=${body.value}`}
              className={cn(plainButton, "gap-2")}
            >
              {labelFor(body.value)}
              <span className="text-sm text-muted-foreground">
                {body.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FeaturedSection({
  vehicles,
  dealer,
}: {
  vehicles: VehicleCardData[];
  dealer: DealerPublic;
}) {
  if (vehicles.length === 0) return null;
  return (
    <section className={section}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className={heading}>Featured cars</h2>
        <Link
          prefetch={false}
          href="/inventory"
          className="flex min-h-11 items-center underline"
        >
          See all cars
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((vehicle) => (
          <li key={vehicle.id} className="flex [&>article]:flex-1">
            <VehicleCard vehicle={vehicle} dealer={dealer} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AboutSection({ dealer }: { dealer: DealerPublic }) {
  if (!dealer.aboutBlurb) return null;
  return (
    <section className={section}>
      <h2 className={heading}>About {dealer.name}</h2>
      <p className="max-w-3xl text-lg whitespace-pre-line">
        {dealer.aboutBlurb}
      </p>
      <Link
        prefetch={false}
        href="/about"
        className="flex min-h-11 items-center self-start underline"
      >
        More about us
      </Link>
    </section>
  );
}

export function ReviewsSection({
  reviews,
  dealer,
}: {
  reviews: Review[];
  dealer: DealerPublic;
}) {
  if (!dealer.features.reviews || reviews.length === 0) return null;
  return (
    <section className={section}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className={heading}>What our customers say</h2>
        <Link
          prefetch={false}
          href="/reviews"
          className="flex min-h-11 items-center underline"
        >
          Read all reviews
        </Link>
      </div>
      <ReviewList reviews={reviews.slice(0, 3)} />
    </section>
  );
}

export function LocationSection({ dealer }: { dealer: DealerPublic }) {
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ].filter(Boolean);
  if (address.length === 0 && dealer.hours.length === 0) return null;

  return (
    <section className={section}>
      <h2 className={heading}>Visit us</h2>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <address className="not-italic">
            {address.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </address>
          <HoursTable dealer={dealer} />
        </div>
        <MapEmbed dealer={dealer} />
      </div>
    </section>
  );
}

export function ContactSection({ dealer }: { dealer: DealerPublic }) {
  return (
    <section className="bg-muted">
      <div className={cn(section, "items-start")}>
        <h2 className={heading}>Have a question?</h2>
        <p className="text-lg">We are happy to help you find the right car.</p>
        <div className="flex flex-wrap gap-3">
          {dealer.phone && (
            <a href={telHref(dealer.phone)} className={brandButton}>
              Call {dealer.phone}
            </a>
          )}
          <Link prefetch={false} href="/contact" className={plainButton}>
            Send us a message
          </Link>
        </div>
      </div>
    </section>
  );
}
