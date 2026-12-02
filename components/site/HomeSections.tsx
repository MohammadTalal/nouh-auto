import type { CSSProperties } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CarFront,
  Clock,
  CreditCard,
  KeyRound,
  MapPin,
  Navigation,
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
import { cityLine } from "@/lib/seo/meta";
import { heroVideo } from "@/lib/storage/library";
import { isDealerAssetPath } from "@/lib/storage/paths";
import { publicFileUrl } from "@/lib/storage/urls";
import { DEFAULT_SLIDE_SECONDS, resolveSlides } from "@/lib/storage/slides";
import {
  carGridClass,
  HERO_ALIGN,
  HERO_SPOT,
  heroPlacement,
  isTopSpot,
  type HeroSpot,
} from "@/lib/theme/layout";
import { cn } from "@/lib/utils";
import { labelFor } from "@/lib/validation/constants";
import { BODY_GROUPS, bodyGroupHref } from "@/lib/inventory/body-groups";
import { isGoogleMapsUrl } from "@/lib/validation/urls";
import type { Highlight } from "@/lib/validation/dealer-settings";
import { BodyStyleDrawing } from "./BodyStyleDrawing";
import { HeroSlideshow } from "./HeroSlideshow";
import { AddressBar } from "@/components/site/AddressBar";
import { HoursTable } from "./HoursTable";
import { MapEmbed } from "./MapEmbed";
import { ReviewCard, ReviewList } from "./ReviewList";
import { Carousel } from "./Carousel";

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

// a section heading with a short bar in the accent colour above it; with
// two-tone headings (SPEC 27.1) its last word takes the brand colour
function Heading({ children }: { children: React.ReactNode }) {
  const text = Array.isArray(children) ? children.join("") : children;
  const words = typeof text === "string" ? text.trim().split(/\s+/) : null;
  return (
    <h2 data-heading className="text-3xl font-semibold sm:text-4xl">
      <span
        aria-hidden
        data-heading-bar
        className="mb-4 block h-1 w-14 rounded-full bg-site-accent"
      />
      {words && words.length > 1 ? (
        <>
          {words.slice(0, -1).join(" ")}{" "}
          <span data-heading-last>{words.at(-1)}</span>
        </>
      ) : (
        children
      )}
    </h2>
  );
}

// headline and quick search; the dealer's theme picks one of six layouts
export function HeroSection({
  dealer,
  facets,
}: {
  dealer: DealerPublic;
  facets: Facets | null;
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
  // two halves: the photo or video sits beside the text, not behind it
  // several photos and videos, one after another; they replace the single one
  const slides = resolveSlides(dealer.theme.heroSlides);
  const anyMedia = Boolean(slides.length || video || dealer.heroImageUrl);
  const side = layout === "halves" && anyMedia;
  const hasMedia = !side && anyMedia;

  // which part of the photo or video stays in view when it is cropped
  const position = {
    objectPosition: dealer.theme.heroPosition.replace("-", " "),
  };
  // the dealer's own strength for the search box; a faint box gets white labels
  const box = dealer.theme.heroSearchOpacity;
  // where the dealer put the headline and the search box, if they chose
  const spots = heroPlacement(dealer.theme);
  const faintBox =
    hasMedia &&
    box !== undefined &&
    box < 50 &&
    !(spots.placed && spots.search === "below");
  const searchLabel = cn(
    "flex flex-col gap-1 text-sm font-medium",
    faintBox &&
      "text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.7)] [&>select]:[text-shadow:none]",
  );
  const media = (className: string) =>
    slides.length > 0 ? (
      <HeroSlideshow
        slides={slides}
        seconds={dealer.theme.heroSlideSeconds ?? DEFAULT_SLIDE_SECONDS}
        className={className}
        style={position}
      />
    ) : video ? (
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

  const words = (
    <>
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
    </>
  );

  const search =
    facets && total > 0 ? (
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
          box !== undefined && box < 100 && "shadow-none backdrop-blur-sm",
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
    );

  const colours = hasMedia
    ? "bg-black text-white"
    : "bg-brand text-brand-foreground dark:bg-background dark:text-foreground";
  const backdrop = (
    <>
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
                : centered || spots.placed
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
    </>
  );

  // The dealer placed the headline or the search box by hand: each sits at its
  // own spot over the picture (stacked on a phone), or in a strip under it.
  if (spots.placed) {
    const overText = spots.text !== "below";
    const overSearch = spots.search !== "below";
    const at = (spot: HeroSpot, wide: boolean, children: React.ReactNode) => (
      <div
        className={cn(
          "flex flex-col gap-6 md:absolute",
          wide
            ? "md:w-[min(46rem,calc(100%-2rem))]"
            : "md:max-w-[min(48rem,calc(100%-2rem))]",
          HERO_SPOT[spot],
          HERO_ALIGN[spot],
          // leave room for a see-through menu over the picture
          hasMedia && isTopSpot(spot) && "md:[.header-overlay_&]:top-28",
        )}
      >
        {children}
      </div>
    );

    return (
      <section data-hero data-hero-media={hasMedia ? "" : undefined}>
        <div
          className={cn(
            "relative isolate overflow-hidden",
            colours,
            small
              ? "md:h-[24rem]"
              : layout === "full"
                ? "md:h-[85svh]"
                : "md:h-[34rem]",
            !overText && !overSearch && "min-h-56",
          )}
        >
          {backdrop}
          <div
            data-hero-inner
            className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 md:block md:h-full md:py-0"
          >
            {overText && overSearch && spots.together ? (
              at(
                spots.text as HeroSpot,
                true,
                <>
                  {words}
                  {search}
                </>,
              )
            ) : (
              <>
                {overText && at(spots.text as HeroSpot, false, words)}
                {overSearch && at(spots.search as HeroSpot, true, search)}
              </>
            )}
          </div>
        </div>
        {(!overText || !overSearch) && (
          <div
            data-search-band
            className={
              dealer.theme.headerStyle === "classic"
                ? "bg-[color-mix(in_oklab,var(--site-secondary)_88%,white)] text-site-secondary-foreground"
                : "bg-background text-foreground"
            }
          >
            <div
              className={cn(
                "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8",
                centered && "items-center text-center",
              )}
            >
              {!overText && words}
              {!overSearch && search}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      data-hero
      data-hero-media={hasMedia ? "" : undefined}
      className={cn(
        "relative isolate overflow-hidden",
        colours,
        side && "grid lg:grid-cols-2",
      )}
    >
      {backdrop}

      <div
        data-hero-inner
        className={cn(
          "mx-auto grid w-full items-center gap-10 px-4",
          side ? "max-w-3xl lg:px-10" : "max-w-7xl",
          small ? "py-8 sm:py-12" : "py-12 sm:py-20",
          layout === "full" && "min-h-[80svh] content-center",
        )}
      >
        <div
          className={cn(
            "flex flex-col gap-6",
            centered && "items-center text-center",
          )}
        >
          {words}
          {search}
        </div>
      </div>

      {side && (
        <div className="relative min-h-64 lg:min-h-[34rem]">
          {media("absolute inset-0 size-full object-cover")}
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

// the fixed body groups, shown with or without cars in stock
const bodyGroups = (stocked: FacetOption[]) =>
  BODY_GROUPS.map((group) => ({
    ...group,
    href: bodyGroupHref(group.bodies),
    count: stocked
      .filter((body) =>
        (group.bodies as readonly string[]).includes(body.value),
      )
      .reduce((sum, body) => sum + body.count, 0),
  }));

export function BodyStylesSection({
  bodies: stocked,
  look = "tiles",
}: {
  bodies: FacetOption[];
  look?: DealerPublic["theme"]["bodyStyleLook"];
}) {
  const groups = bodyGroups(stocked);
  if (look === "drawings") {
    return (
      <section className={section}>
        <div className="flex justify-center [&_[data-heading]]:text-center [&_[data-heading-bar]]:mx-auto">
          <Heading>Search by body style</Heading>
        </div>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-8">
          {groups.map((body) => (
            <li key={body.label} className="w-[calc(50%-0.5rem)] sm:w-44">
              <Link
                prefetch={false}
                href={body.href}
                className="group flex min-h-11 flex-col items-center gap-3 text-center"
              >
                <BodyStyleDrawing
                  body={body.drawing}
                  className="h-16 w-40 text-brand transition-transform group-hover:scale-105"
                />
                <span className="font-semibold">
                  {body.label}
                  <span className="sr-only">
                    , {body.count} {body.count === 1 ? "car" : "cars"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <section className={section}>
      <Heading>Search by body style</Heading>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {groups.map((body) => (
          <li key={body.label}>
            <Link
              prefetch={false}
              href={body.href}
              className="flex min-h-20 items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-site-accent"
            >
              <CarFront aria-hidden className="size-7 shrink-0" />
              <span className="flex flex-col">
                <span className="font-semibold">{body.label}</span>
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
      {dealer.theme.featuredLayout === "carousel" && vehicles.length > 1 ? (
        <Carousel
          label="Featured cars"
          itemClassName="basis-full sm:basis-1/2 lg:basis-1/3 xl:basis-1/4 [&>article]:flex-1"
        >
          {vehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} dealer={dealer} />
          ))}
        </Carousel>
      ) : dealer.theme.motion === "lively" && vehicles.length >= 3 ? (
        <FeaturedStrip vehicles={vehicles} dealer={dealer} />
      ) : (
        <ul className={cn("grid gap-6", carGridClass(dealer.theme))}>
          {vehicles.map((vehicle) => (
            <li key={vehicle.id} className="flex [&>article]:flex-1">
              <VehicleCard vehicle={vehicle} dealer={dealer} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// "Lively" motion: the featured cars glide past and stop under the pointer. A
// second, hidden copy makes the loop seamless; with reduced motion it is a row to swipe.
function FeaturedStrip({
  vehicles,
  dealer,
}: {
  vehicles: VehicleCardData[];
  dealer: DealerPublic;
}) {
  return (
    <div
      data-marquee
      className="-mx-4 snap-x overflow-x-auto px-4 pb-2"
      style={
        { "--marquee-seconds": `${vehicles.length * 6}s` } as CSSProperties
      }
    >
      <ul data-marquee-track className="flex w-max">
        {[...vehicles, ...vehicles].map((vehicle, at) => {
          const copy = at >= vehicles.length;
          return (
            <li
              key={`${vehicle.id}-${at}`}
              data-marquee-copy={copy ? "" : undefined}
              aria-hidden={copy || undefined}
              inert={copy}
              // spacing on each card, not a gap, so half the row is exactly one copy
              className="flex w-72 shrink-0 snap-start pr-6 [&>article]:flex-1"
            >
              <VehicleCard vehicle={vehicle} dealer={dealer} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AboutSection({ dealer }: { dealer: DealerPublic }) {
  if (!dealer.aboutBlurb) return null;
  const photo =
    dealer.theme.aboutStyle === "photoPanel" &&
    dealer.theme.aboutPhoto &&
    isDealerAssetPath(dealer.theme.aboutPhoto, dealer.id, "about")
      ? publicFileUrl("dealer-assets", dealer.theme.aboutPhoto)
      : null;
  if (photo) {
    return (
      <section data-about-photo className="relative isolate overflow-hidden">
        <img
          src={photo}
          alt=""
          width={1920}
          height={1080}
          loading="lazy"
          className="absolute inset-0 -z-10 size-full object-cover"
        />
        <div className="mx-auto w-full max-w-7xl px-4 py-(--section-y)">
          {/* a see-through dark panel: white text stays readable on any photo */}
          <div className="dark flex max-w-xl flex-col gap-6 bg-black/70 p-8 text-white backdrop-blur-[2px] [--background:transparent] [--foreground:white]">
            <Heading>Welcome to {dealer.name}</Heading>
            <p className="text-lg whitespace-pre-line">{dealer.aboutBlurb}</p>
            {dealer.features.about && (
              <Link
                prefetch={false}
                href="/about"
                className={cn(brandButton, "self-start")}
              >
                Read more
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }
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
      {dealer.theme.reviewsLayout === "carousel" && reviews.length > 1 ? (
        <Carousel
          label="Customer reviews"
          itemClassName="basis-full sm:basis-1/2 lg:basis-1/3"
        >
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              googleUrl={dealer.googleMapsUrl}
              clamp
            />
          ))}
        </Carousel>
      ) : (
        <ReviewList reviews={reviews} googleUrl={dealer.googleMapsUrl} clamp />
      )}
    </section>
  );
}

// where to find the dealer: address, hours and the map; the dealer picks which and how
export function LocationSection({ dealer }: { dealer: DealerPublic }) {
  const { visitContent, visitMapPlace, visitMapSize } = dealer.theme;
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ].filter(Boolean);
  const hasMap = Boolean(
    dealer.mapEmbedUrl && isGoogleMapsUrl(dealer.mapEmbedUrl),
  );
  // without a map link there is nothing to show but the details
  const showMap = hasMap && visitContent !== "details";
  const showAddress = (visitContent !== "map" || !hasMap) && address.length > 0;
  const showHours =
    (visitContent === "all" || visitContent === "details" || !hasMap) &&
    dealer.hours.length > 0;
  const details = showAddress || showHours;
  if (!showMap && !details) return null;

  // beside the details the map keeps its shape; on its own row it is wide and low
  const beside =
    details && (visitMapPlace === "left" || visitMapPlace === "right");
  const full = showMap && !beside && visitMapSize === "full";
  // the map card: the address strip, when it is on, is its top edge
  const mapBlock = showMap && (
    <div
      data-visit-map
      className={cn(
        "flex flex-col overflow-hidden",
        !full && "rounded-2xl border shadow-sm",
      )}
    >
      <AddressBar dealer={dealer} place="map" />
      <MapEmbed
        dealer={dealer}
        className={cn(
          "rounded-none",
          beside
            ? "aspect-[4/3] md:aspect-auto md:min-h-80 md:flex-1"
            : "aspect-[4/3] md:aspect-[21/9]",
        )}
      />
    </div>
  );
  const directions = address.length > 0 && (
    <a
      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.join(", "))}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(brandButton, "gap-2 self-start")}
    >
      <Navigation aria-hidden className="size-5" />
      Get directions
    </a>
  );
  const detailsBlock = details && (
    <div className="flex flex-col gap-6 rounded-2xl border bg-card p-6 shadow-sm">
      {showAddress && (
        <div className="flex gap-3">
          <MapPin aria-hidden className="mt-1 size-5 shrink-0 text-brand" />
          <address className="text-lg not-italic">
            {address.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </address>
        </div>
      )}
      {dealer.phone && (
        <a
          href={telHref(dealer.phone)}
          className="flex min-h-11 items-center gap-3 text-lg font-semibold hover:underline"
        >
          <Phone aria-hidden className="size-5 shrink-0 text-brand" />
          {dealer.phone}
        </a>
      )}
      {showHours && (
        <div className="flex flex-col gap-2 border-t pt-5">
          <p className="flex items-center gap-3 font-semibold">
            <Clock aria-hidden className="size-5 shrink-0 text-brand" />
            Opening hours
          </p>
          <HoursTable dealer={dealer} />
        </div>
      )}
      {showAddress && directions}
    </div>
  );
  const mapFirst = visitMapPlace === "left" || visitMapPlace === "top";

  // the map from edge to edge of the screen, with the rest in the usual column
  if (full) {
    return (
      <section className="flex w-full flex-col gap-8 py-(--section-y)">
        <div className="mx-auto w-full max-w-7xl px-4">
          <Heading>Visit us</Heading>
        </div>
        {mapFirst && mapBlock}
        {detailsBlock && (
          <div className="mx-auto w-full max-w-7xl px-4">{detailsBlock}</div>
        )}
        {!mapFirst && mapBlock}
      </section>
    );
  }

  return (
    <section className={section}>
      <Heading>Visit us</Heading>
      <div
        className={cn(
          "grid gap-6 md:gap-8",
          beside && showMap && "md:grid-cols-2 md:items-stretch",
          // a single block does not need the whole width unless asked
          !beside && visitMapSize === "normal" && "mx-auto w-full max-w-4xl",
        )}
      >
        {mapFirst && mapBlock}
        {detailsBlock}
        {!mapFirst && mapBlock}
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
