import {
  ArrowRight,
  CarFront,
  CreditCard,
  KeyRound,
  Repeat,
  Search,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { VehicleCard } from "@/components/vehicle/VehicleCard";
import type { Review } from "@/lib/db/content";
import type {
  DealerPublic,
  Facets,
  FacetOption,
  VehicleCardData,
} from "@/lib/db/models";
import { formatPrice, telHref } from "@/lib/inventory/format";
import { financingHref } from "@/lib/inventory/links";
import { cityLine } from "@/lib/seo/meta";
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
  "h-12 bg-background px-6 text-base text-foreground",
);
const section = "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12";
const selectClass =
  "h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground";

const PRICE_STEPS = [10000, 15000, 20000, 25000, 30000, 40000, 50000];

// a section heading with a short bar in the dealer's colour above it
function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-2xl font-semibold sm:text-3xl">
      <span aria-hidden className="mb-3 block h-1 w-12 rounded-full bg-brand" />
      {children}
    </h2>
  );
}

// big photo (or the brand colour) with the headline and a quick search on it
export function HeroSection({
  dealer,
  facets,
}: {
  dealer: DealerPublic;
  facets: Facets | null;
}) {
  const video = dealer.heroVideoUrl?.startsWith("https://")
    ? dealer.heroVideoUrl
    : null;
  const hasMedia = Boolean(video || dealer.heroImageUrl);
  const place = cityLine(dealer);
  const total = facets?.total ?? 0;

  return (
    <section
      className={cn(
        "relative isolate overflow-hidden bg-brand",
        hasMedia ? "text-white" : "text-brand-foreground",
      )}
    >
      {video ? (
        <video
          src={video}
          poster={dealer.heroImageUrl ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
          className="absolute inset-0 -z-10 size-full object-cover"
        />
      ) : (
        dealer.heroImageUrl && (
          <img
            src={dealer.heroImageUrl}
            alt=""
            width={1920}
            height={1080}
            fetchPriority="high"
            className="absolute inset-0 -z-10 size-full object-cover"
          />
        )
      )}
      {hasMedia && (
        <div aria-hidden className="absolute inset-0 -z-10 bg-black/60" />
      )}

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-14 sm:py-24">
        {place && (
          <p className="text-sm font-semibold tracking-widest uppercase opacity-90">
            Used cars in {place}
          </p>
        )}
        <h1 className="max-w-3xl text-4xl leading-tight font-bold sm:text-6xl">
          {dealer.heroHeadline ?? dealer.name}
        </h1>
        {dealer.heroSubheadline && (
          <p className="max-w-2xl text-lg sm:text-xl">
            {dealer.heroSubheadline}
          </p>
        )}

        {facets && total > 0 ? (
          <form
            action="/inventory"
            method="get"
            role="search"
            aria-label="Find a car"
            className="mt-2 grid max-w-4xl gap-3 rounded-xl bg-background p-4 text-foreground shadow-xl sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className="flex flex-col gap-1 text-sm font-medium">
              Make
              <select name="make" defaultValue="" className={selectClass}>
                <option value="">Any make</option>
                {facets.makes.map((make) => (
                  <option key={make.value} value={make.value}>
                    {make.value}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Body type
              <select name="body" defaultValue="" className={selectClass}>
                <option value="">Any body type</option>
                {facets.bodies.map((body) => (
                  <option key={body.value} value={body.value}>
                    {labelFor(body.value)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Max price
              <select name="priceMax" defaultValue="" className={selectClass}>
                <option value="">Any price</option>
                {PRICE_STEPS.map((price) => (
                  <option key={price} value={price}>
                    Up to {formatPrice(price * 100)}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={cn(brandButton, "self-end")}>
              <Search aria-hidden className="size-5" />
              Search {total} {total === 1 ? "car" : "cars"}
            </button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Link prefetch={false} href="/inventory" className={plainButton}>
              Browse inventory
            </Link>
            <Link prefetch={false} href="/contact" className={plainButton}>
              Contact us
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

// short reasons to buy here; each one follows a feature the dealer switched on
export function HighlightsSection({ dealer }: { dealer: DealerPublic }) {
  const { features } = dealer;
  const financing = financingHref(dealer);
  const items = [
    {
      icon: Tag,
      title: "Clear pricing",
      text: dealer.priceDisclaimer,
      href: "/inventory",
      show: true,
    },
    {
      icon: CreditCard,
      title: "Financing available",
      text: "Apply in a few minutes.",
      href: financing,
      show: features.financing,
    },
    {
      icon: Repeat,
      title: "Trade-ins welcome",
      text: "Get a value for your car.",
      href: "/trade-in",
      show: features.tradeIn,
    },
    {
      icon: KeyRound,
      title: "Test drives",
      text: "Book a time that suits you.",
      href: "/book-a-test-drive",
      show: features.testDrive,
    },
  ].filter((item) => item.show);

  return (
    <section className="border-b bg-muted/50">
      <ul className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, text, href }) => (
          <li key={title}>
            <a
              href={href}
              className="flex h-full items-start gap-3 rounded-xl bg-background p-4 shadow-sm ring-1 ring-border hover:ring-brand"
              {...(href.startsWith("https://")
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">{title}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BodyStylesSection({ bodies }: { bodies: FacetOption[] }) {
  if (bodies.length === 0) return null;
  return (
    <section className={section}>
      <Heading>Search by body style</Heading>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {bodies.map((body) => (
          <li key={body.value}>
            <Link
              prefetch={false}
              href={`/inventory?body=${body.value}`}
              className="flex min-h-20 items-center gap-3 rounded-xl border bg-card p-4 hover:border-brand"
            >
              <CarFront aria-hidden className="size-6 shrink-0" />
              <span className="flex flex-col">
                <span className="font-semibold">{labelFor(body.value)}</span>
                <span className="text-sm text-muted-foreground">
                  {body.count} {body.count === 1 ? "car" : "cars"}
                </span>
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
      <Heading>Featured cars</Heading>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((vehicle) => (
          <li key={vehicle.id} className="flex [&>article]:flex-1">
            <VehicleCard vehicle={vehicle} dealer={dealer} />
          </li>
        ))}
      </ul>
      <Link
        prefetch={false}
        href="/inventory"
        className={cn(plainButton, "self-center")}
      >
        See all cars
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  );
}

export function AboutSection({ dealer }: { dealer: DealerPublic }) {
  if (!dealer.aboutBlurb) return null;
  return (
    <section className="bg-muted/50">
      <div className={section}>
        <Heading>About {dealer.name}</Heading>
        <p className="max-w-3xl text-lg whitespace-pre-line">
          {dealer.aboutBlurb}
        </p>
        <Link
          prefetch={false}
          href="/about"
          className={cn(plainButton, "self-start")}
        >
          More about us
        </Link>
      </div>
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
      <Heading>What our customers say</Heading>
      <ReviewList reviews={reviews.slice(0, 3)} />
      <Link
        prefetch={false}
        href="/reviews"
        className={cn(plainButton, "self-center")}
      >
        Read all reviews
      </Link>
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
      <Heading>Visit us</Heading>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <address className="text-lg not-italic">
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

// a full-width band in the dealer's colour
export function ContactSection({ dealer }: { dealer: DealerPublic }) {
  return (
    <section className="bg-brand text-brand-foreground">
      <div className={cn(section, "items-start")}>
        <h2 className="text-2xl font-semibold sm:text-3xl">Have a question?</h2>
        <p className="text-lg">We are happy to help you find the right car.</p>
        <div className="flex flex-wrap gap-3">
          {dealer.phone && (
            <a href={telHref(dealer.phone)} className={plainButton}>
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
