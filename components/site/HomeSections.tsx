import {
  ArrowRight,
  BadgeCheck,
  CarFront,
  Clock,
  CreditCard,
  KeyRound,
  MapPin,
  Phone,
  Repeat,
  Search,
  ShieldCheck,
  Star,
  Tag,
  ThumbsUp,
  Truck,
  Wrench,
  type LucideIcon,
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
import { defaultHighlights, highlightHref } from "@/lib/inventory/highlights";
import { vehicleTitle } from "@/lib/inventory/links";
import { cityLine } from "@/lib/seo/meta";
import { heroVideo } from "@/lib/storage/library";
import { carGridClass } from "@/lib/theme/layout";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import type { Highlight } from "@/lib/validation/dealer-settings";
import { HoursTable } from "./HoursTable";
import { MapEmbed } from "./MapEmbed";
import { ReviewList } from "./ReviewList";

const brandButton = cn(
  buttonVariants(),
  "btn-primary h-12 bg-brand px-6 text-base font-semibold text-brand-foreground hover:bg-brand/90",
);
const plainButton = cn(
  buttonVariants({ variant: "outline" }),
  "btn-plain h-12 bg-background px-6 text-base text-foreground",
);
const section =
  "mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-(--section-y)";
const selectClass =
  "h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground";

const PRICE_STEPS = [10000, 15000, 20000, 25000, 30000, 40000, 50000];

// a section heading with a short bar in the accent colour above it
function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 data-heading className="text-3xl font-semibold sm:text-4xl">
      <span
        aria-hidden
        data-heading-bar
        className="mb-4 block h-1 w-14 rounded-full bg-site-accent"
      />
      {children}
    </h2>
  );
}

// the large photo of the dealer's top car, next to the headline
function Showcase({ vehicle }: { vehicle: VehicleCardData }) {
  if (!vehicle.cover) return null;
  const price =
    vehicle.status === "sold" || vehicle.callForPrice
      ? null
      : (vehicle.specialPriceCents ?? vehicle.priceCents);

  return (
    <Link
      prefetch={false}
      href={`/inventory/${vehicle.slug}`}
      className="group relative block overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/10 dark:ring-white/15"
    >
      <img
        src={vehicle.cover.thumbUrl}
        srcSet={`${vehicle.cover.thumbUrl} 480w, ${vehicle.cover.fullUrl} 1600w`}
        sizes="(min-width: 1024px) 600px, 100vw"
        alt={vehicle.cover.alt}
        width={vehicle.cover.width}
        height={vehicle.cover.height}
        fetchPriority="high"
        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-5 pt-20 text-white">
        <span className="flex flex-col">
          <span className="text-xs font-semibold tracking-[0.2em] uppercase opacity-80">
            In stock now
          </span>
          <span className="text-xl font-semibold sm:text-2xl">
            {vehicleTitle(vehicle)}
          </span>
        </span>
        {price !== null && (
          <span className="text-2xl font-bold sm:text-3xl">
            {formatPrice(price)}
          </span>
        )}
      </span>
    </Link>
  );
}

// headline and quick search; the dealer's theme picks one of six layouts
export function HeroSection({
  dealer,
  facets,
  showcase,
}: {
  dealer: DealerPublic;
  facets: Facets | null;
  showcase: VehicleCardData | null;
}) {
  const video = heroVideo(dealer.heroVideoUrl);
  const place = cityLine(dealer);
  const total = facets?.total ?? 0;
  const layout = dealer.theme.heroLayout;
  // the dealer's own strength for the shade over the photo, when set
  const tint = dealer.theme.heroTintOpacity;
  // and for the headline text over it
  const textOpacity = dealer.theme.heroTextOpacity;
  const textStyle =
    textOpacity === undefined ? undefined : { opacity: textOpacity / 100 };
  const centered = layout === "centered" || layout === "full";
  const small = layout === "compact" || layout === "search";
  const cover = showcase?.cover ?? null;
  // only the split layout shows a car beside the headline
  const car = layout === "split" && cover ? showcase : null;
  // two halves: the photo or video sits beside the text, not behind it
  const side =
    layout === "halves" && Boolean(video || dealer.heroImageUrl || cover);
  const hasMedia = !side && Boolean(video || dealer.heroImageUrl);

  // which part of the photo or video stays in view when it is cropped
  const position = {
    objectPosition: dealer.theme.heroPosition.replace("-", " "),
  };
  // the dealer's own strength for the search box; a faint box gets white labels
  const box = dealer.theme.heroSearchOpacity;
  const faintBox = hasMedia && box !== undefined && box < 50;
  const searchLabel = cn(
    "flex flex-col gap-1 text-sm font-medium",
    faintBox &&
      "text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.7)] [&>select]:[text-shadow:none]",
  );
  const media = (className: string) =>
    video ? (
      <video
        src={video.src}
        poster={dealer.heroImageUrl ?? video.poster ?? undefined}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden
        style={position}
        className={className}
      />
    ) : dealer.heroImageUrl ? (
      <img
        src={dealer.heroImageUrl}
        alt=""
        width={1920}
        height={1080}
        fetchPriority="high"
        style={position}
        className={className}
      />
    ) : null;

  return (
    <section
      data-hero
      data-hero-media={hasMedia ? "" : undefined}
      className={cn(
        "relative isolate overflow-hidden",
        hasMedia
          ? "bg-black text-white"
          : "bg-brand text-brand-foreground dark:bg-background dark:text-foreground",
        side && "grid lg:grid-cols-2",
      )}
    >
      {hasMedia && media("absolute inset-0 -z-10 size-full object-cover")}
      {hasMedia ? (
        <div
          aria-hidden
          style={tint === undefined ? undefined : { opacity: tint / 100 }}
          className={cn(
            "absolute inset-0 -z-10",
            // a wash of the dealer's colour, darkened so white text stays readable
            dealer.theme.heroTint === "brand"
              ? "bg-[color-mix(in_oklab,var(--brand)_55%,black)] opacity-85"
              : tint !== undefined
                ? "bg-black"
                : centered
                  ? "bg-black/60"
                  : "bg-gradient-to-r from-black/85 via-black/60 to-black/30",
          )}
        />
      ) : (
        // a soft glow in the dealer's colour, only in the dark style
        <div
          aria-hidden
          className="absolute inset-0 -z-10 hidden bg-[radial-gradient(55%_70%_at_85%_15%,color-mix(in_oklab,var(--brand)_55%,transparent),transparent)] dark:block"
        />
      )}

      <div
        data-hero-inner
        className={cn(
          "mx-auto grid w-full items-center gap-10 px-4",
          side ? "max-w-3xl lg:px-10" : "max-w-7xl",
          small ? "py-8 sm:py-12" : "py-12 sm:py-20",
          layout === "full" && "min-h-[80svh] content-center",
          car && "lg:grid-cols-[1.05fr_1fr]",
        )}
      >
        <div
          className={cn(
            "flex flex-col gap-6",
            centered && "items-center text-center",
          )}
        >
          {place && (
            <p
              style={textStyle}
              className="flex items-center gap-3 text-sm font-semibold tracking-[0.2em] uppercase"
            >
              <span
                aria-hidden
                className="h-0.5 w-10 bg-current dark:bg-site-accent"
              />
              Used cars in {place}
            </p>
          )}
          <h1
            style={textStyle}
            className={cn(
              "leading-[1.05] font-bold",
              small
                ? "max-w-3xl text-4xl sm:text-5xl"
                : layout === "full"
                  ? "max-w-5xl text-5xl sm:text-8xl"
                  : side
                    ? "max-w-3xl text-4xl sm:text-6xl"
                    : "max-w-3xl text-5xl sm:text-7xl",
            )}
          >
            {dealer.heroHeadline ?? dealer.name}
          </h1>
          {dealer.heroSubheadline && (
            <p
              style={textStyle}
              className="max-w-2xl text-lg opacity-90 sm:text-xl"
            >
              {dealer.heroSubheadline}
            </p>
          )}

          {facets && total > 0 ? (
            <form
              action="/inventory"
              method="get"
              role="search"
              aria-label="Find a car"
              style={
                box === undefined
                  ? undefined
                  : {
                      backgroundColor: `color-mix(in oklab, var(--hero-box) ${box}%, transparent)`,
                    }
              }
              className={cn(
                "mt-2 grid w-full gap-3 rounded-2xl bg-background p-4 text-left text-foreground shadow-2xl [--hero-box:var(--background)] dark:bg-card dark:ring-1 dark:ring-white/10 dark:[--hero-box:var(--card)]",
                box !== undefined &&
                  box < 100 &&
                  "shadow-none backdrop-blur-sm",
                layout === "search"
                  ? "sm:grid-cols-2 lg:grid-cols-4"
                  : "max-w-3xl sm:grid-cols-3",
              )}
            >
              <label className={searchLabel}>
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
              <label className={searchLabel}>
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
              <label className={searchLabel}>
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
              <button
                type="submit"
                className={cn(
                  brandButton,
                  layout === "search" ? "self-end" : "sm:col-span-3",
                )}
              >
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

        {car && <Showcase vehicle={car} />}
      </div>

      {side && (
        <div className="relative min-h-64 lg:min-h-[34rem]">
          {media("absolute inset-0 size-full object-cover") ??
            (cover && (
              <img
                src={cover.fullUrl}
                alt={cover.alt}
                width={cover.width}
                height={cover.height}
                fetchPriority="high"
                style={position}
                className="absolute inset-0 size-full object-cover"
              />
            ))}
        </div>
      )}
    </section>
  );
}

const HIGHLIGHT_ICONS: Record<Highlight["icon"], LucideIcon> = {
  tag: Tag,
  card: CreditCard,
  repeat: Repeat,
  key: KeyRound,
  shield: ShieldCheck,
  star: Star,
  clock: Clock,
  wrench: Wrench,
  truck: Truck,
  thumb: ThumbsUp,
  badge: BadgeCheck,
  pin: MapPin,
  phone: Phone,
  car: CarFront,
};
const HIGHLIGHT_COLUMNS = [
  "",
  "",
  "sm:grid-cols-2",
  "sm:grid-cols-3",
  "sm:grid-cols-2 lg:grid-cols-4",
];

// short reasons to buy here: the dealer's own list, or one that follows their features
export function HighlightsSection({ dealer }: { dealer: DealerPublic }) {
  const items = dealer.theme.highlights ?? defaultHighlights(dealer);
  if (items.length === 0) return null;

  return (
    <section data-band className="border-y bg-muted/50 dark:bg-card">
      <ul
        className={cn(
          "mx-auto grid w-full max-w-7xl gap-x-8 gap-y-2 px-4 py-6",
          HIGHLIGHT_COLUMNS[items.length],
        )}
      >
        {items.map(({ icon, title, text, link }, index) => {
          const Icon = HIGHLIGHT_ICONS[icon];
          const href = highlightHref(link, dealer);
          const content = (
            <>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-site-accent text-site-accent-foreground">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold group-hover:underline">
                  {title}
                </span>
                {text && (
                  <span className="text-sm text-muted-foreground">{text}</span>
                )}
              </span>
            </>
          );
          const row = "flex min-h-16 items-center gap-4 rounded-xl p-2";
          return (
            <li key={index}>
              {href ? (
                <a
                  href={href}
                  className={cn("group", row)}
                  {...(href.startsWith("https://")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  {content}
                </a>
              ) : (
                <div className={row}>{content}</div>
              )}
            </li>
          );
        })}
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
              className="flex min-h-20 items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-site-accent"
            >
              <CarFront aria-hidden className="size-7 shrink-0" />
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Heading>Featured cars</Heading>
        <Link
          prefetch={false}
          href="/inventory"
          className={cn(plainButton, "h-11")}
        >
          See all cars
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
      <ul className={cn("grid gap-6", carGridClass(dealer.theme))}>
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
    <section data-band className="border-y bg-muted/50 dark:bg-card">
      <div className={section}>
        <Heading>About {dealer.name}</Heading>
        <p className="max-w-3xl text-lg whitespace-pre-line">
          {dealer.aboutBlurb}
        </p>
        {dealer.features.about && (
          <Link
            prefetch={false}
            href="/about"
            className={cn(plainButton, "self-start")}
          >
            More about us
          </Link>
        )}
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Heading>What our customers say</Heading>
        <Link
          prefetch={false}
          href="/reviews"
          className={cn(plainButton, "h-11")}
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
      <Heading>Visit us</Heading>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-5 rounded-2xl border bg-card p-6">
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

// a closing call to action: brand colour in the light style, a dark card in the dark style
export function ContactSection({ dealer }: { dealer: DealerPublic }) {
  return (
    <section className="bg-brand text-brand-foreground dark:border-t dark:bg-card dark:text-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-5 px-4 py-(--section-y) md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-semibold sm:text-4xl">
            Have a question?
          </h2>
          <p className="text-lg opacity-90">
            We are happy to help you find the right car.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {dealer.phone && (
            <a
              href={telHref(dealer.phone)}
              className={cn(
                plainButton,
                "dark:border-transparent dark:bg-brand dark:text-brand-foreground",
              )}
            >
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
