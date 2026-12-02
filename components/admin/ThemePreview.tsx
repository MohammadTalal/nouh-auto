"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  HERO_ALIGN,
  HERO_SPOT_PREVIEW,
  heroPlacement,
  siteClasses,
  type HeroSpot,
} from "@/lib/theme/layout";
import {
  paletteVars,
  RADIUS_REM,
  readableOn,
  type Palette,
} from "@/lib/theme/palette";
import type { PreviewPart } from "@/lib/theme/preview-parts";
import { SocialIcon } from "@/components/site/SocialIcon";
import { sectionSurface } from "@/lib/theme/sections";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/validation/dealer-settings";

const FONTS: Record<Theme["font"], string> = {
  sans: "font-sans",
  serif: "font-serif",
  rounded: "font-rounded",
  titillium: "font-titillium",
};
const CARDS: Record<Theme["cardStyle"], string> = {
  outline: "border bg-card",
  shadow: "bg-card shadow-md ring-1 ring-foreground/5",
  flat: "bg-muted",
};
const COLUMNS: Record<Theme["columns"], string> = {
  "2": "grid-cols-2",
  "3": "grid-cols-3",
  "4": "grid-cols-4",
};
const RATIOS: Record<Theme["cardRatio"], string> = {
  "4:3": "aspect-[4/3]",
  "16:9": "aspect-video",
  "1:1": "aspect-square",
};
const BAR_ALIGN: Record<Theme["topBarAlign"], string> = {
  spread: "justify-between",
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
};
// the footer's tone swaps what its colour pair means, as on the site
const FOOTER_TONES: Record<Theme["footerTone"], CSSProperties> = {
  secondary: {},
  primary: {
    "--site-secondary": "var(--brand)",
    "--site-secondary-foreground": "var(--brand-foreground)",
  } as CSSProperties,
  plain: {
    "--site-secondary": "var(--background)",
    "--site-secondary-foreground": "var(--foreground)",
  } as CSSProperties,
};
const SPACING: Record<Theme["spacing"], string> = {
  compact: "py-3",
  normal: "py-5",
  airy: "py-9",
};

// a small picture of one palette, shown on each suggestion
export function PaletteThumb({ palette }: { palette: Palette }) {
  return (
    <span
      aria-hidden
      style={{ backgroundColor: palette.background, color: palette.neutral }}
      className="flex flex-col gap-2 overflow-hidden rounded-md border"
    >
      <span className="flex items-center justify-between gap-2 px-2 pt-2">
        <span className="text-sm font-bold">Aa</span>
        <span
          style={{
            backgroundColor: palette.primary,
            color: readableOn(palette.primary),
          }}
          className="rounded px-2 py-0.5 text-[0.65rem] font-semibold"
        >
          Button
        </span>
      </span>
      <span
        style={{ backgroundColor: palette.accent }}
        className="mx-2 h-1 w-8 rounded-full"
      />
      <span
        style={{ backgroundColor: palette.secondary }}
        className="h-3 w-full"
      />
    </span>
  );
}

// a grey block that stands in for a car photo
function Photo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block bg-[linear-gradient(135deg,var(--muted),var(--border))]",
        className,
      )}
    />
  );
}

function SampleCard({ theme }: { theme: Theme }) {
  const layout = theme.cardLayout;
  const title = <h3 className="text-xs font-semibold">2021 Sample Car</h3>;
  return (
    <div
      className={cn(
        "flex overflow-hidden rounded-lg",
        layout === "list" ? "flex-row" : "flex-col",
        CARDS[theme.cardStyle],
      )}
    >
      <span className={cn("relative", layout === "list" && "w-2/5")}>
        <Photo
          className={
            layout === "list" ? "h-full min-h-16" : RATIOS[theme.cardRatio]
          }
        />
        {layout === "overlay" && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-5 text-white">
            {title}
          </span>
        )}
      </span>
      <span
        className={cn(
          "flex flex-1 flex-col",
          layout === "compact" ? "gap-1 p-1.5" : "gap-1.5 p-2",
        )}
      >
        {layout !== "overlay" && title}
        <span className="text-xs font-bold">$19,995</span>
        <span className="flex gap-1">
          <span className="btn-primary flex-1 rounded-md bg-brand px-2 py-1 text-center text-[0.65rem] font-semibold text-brand-foreground">
            View
          </span>
          {(layout === "standard" || layout === "list") && (
            <span className="btn-plain flex-1 rounded-md border bg-background px-2 py-1 text-center text-[0.65rem]">
              Test drive
            </span>
          )}
        </span>
      </span>
    </div>
  );
}

type Props = {
  theme: Theme;
  foreground: string;
  logoUrl: string | null;
  // the dealer's top photo, or the first frame of their video
  heroUrl: string | null;
  // the part that was just changed; a new tick asks to show it again
  focus?: PreviewFocus | null;
};

export type PreviewFocus = { part: PreviewPart; tick: number };

// a small copy of the public site, drawn with the colours and look being edited
export function ThemePreview({
  theme,
  foreground,
  logoUrl,
  heroUrl,
  focus,
}: Props) {
  const root = useRef<HTMLDivElement>(null);

  // scroll the preview to the part that changed and outline it for a moment
  useEffect(() => {
    const frame = root.current;
    if (!focus || !frame) return;
    const node =
      frame.querySelector<HTMLElement>(`[data-part="${focus.part}"]`) ??
      frame.querySelector<HTMLElement>('[data-part="header"]');
    if (!node) return;
    const scroller = frame.closest<HTMLElement>("[data-preview-scroll]");
    if (scroller && scroller.scrollHeight > scroller.clientHeight) {
      scroller.scrollBy({
        top:
          node.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top -
          56,
        behavior: "smooth",
      });
    }
    node.classList.add("preview-lit");
    const timer = setTimeout(() => node.classList.remove("preview-lit"), 1800);
    return () => {
      clearTimeout(timer);
      node.classList.remove("preview-lit");
    };
  }, [focus]);

  const { vars, dark } = paletteVars(theme);
  // the Visit us part shows a map, so the address strip sits on it, not above the footer
  const previewHasMap = theme.visitContent !== "details";
  // the section colours from Settings, in the order the sections show below
  const surface = (place: number) => {
    const found = sectionSurface(theme, place);
    return found
      ? {
          style: found.vars as CSSProperties,
          className: cn(
            "bg-background text-foreground",
            found.dark ? "dark" : "light",
          ),
        }
      : { style: undefined, className: "" };
  };
  const style = {
    ...vars,
    "--brand": theme.brand,
    "--brand-foreground": foreground,
    "--radius": RADIUS_REM[theme.radius],
  } as CSSProperties;
  const hero = theme.heroLayout;
  const centred = hero === "centered" || hero === "full";
  const small = hero === "compact" || hero === "search";
  // like the site: a top photo sits behind the headline, except in two halves
  const stacked = hero === "full" || theme.headerStyle === "overlay";
  const photoTop = stacked || (heroUrl !== null && hero !== "halves");
  const barItems = [
    theme.topBarText,
    theme.topBarContent === "both" || theme.topBarContent === "address"
      ? "Your address"
      : undefined,
    theme.topBarContent === "both" || theme.topBarContent === "phone"
      ? "Your phone"
      : undefined,
  ].filter((item): item is string => Boolean(item));
  const tint = theme.heroTintOpacity;
  const position = { objectPosition: theme.heroPosition.replace("-", " ") };
  const textStyle =
    theme.heroTextOpacity === undefined
      ? undefined
      : { opacity: theme.heroTextOpacity / 100 };
  const cards = theme.cardLayout === "list" ? 2 : Number(theme.columns);

  const menu = (
    <div
      data-part="header"
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-2",
        theme.headerStyle === "centered" && "flex-col gap-1",
        theme.headerStyle === "overlay"
          ? "text-white"
          : "border-b bg-background text-foreground",
      )}
    >
      {logoUrl ? (
        <img
          src={logoUrl}
          alt=""
          width={120}
          height={32}
          className="h-8 w-auto"
        />
      ) : (
        <span className="font-bold">Your dealership</span>
      )}
      <span className="flex gap-3 text-xs">
        <span>Inventory</span>
        <span>Financing</span>
        <span>Contact</span>
      </span>
      {theme.headerStyle !== "centered" && (
        <span className="btn-primary rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground">
          Call us
        </span>
      )}
    </div>
  );

  const words = (
    <>
      <h2
        style={textStyle}
        className={cn(
          "leading-tight font-bold",
          small ? "text-xl" : hero === "full" ? "text-4xl" : "text-3xl",
        )}
      >
        Find your next car
      </h2>
      <p style={textStyle} className="opacity-90">
        Quality used cars at fair prices.
      </p>
    </>
  );
  const searchBox = (
    <span
      style={
        theme.heroSearchOpacity === undefined
          ? undefined
          : {
              backgroundColor: `color-mix(in oklab, var(--background) ${theme.heroSearchOpacity}%, transparent)`,
            }
      }
      className={cn(
        "mt-1 flex gap-2 rounded-lg bg-background p-2 text-xs text-foreground [&>span:not(.btn-primary)]:bg-background",
        hero === "search" && "self-stretch",
      )}
    >
      <span className="flex-1 rounded border px-2 py-1 whitespace-nowrap">
        Any make
      </span>
      <span className="flex-1 rounded border px-2 py-1 whitespace-nowrap">
        Any price
      </span>
      <span className="btn-primary rounded bg-brand px-3 py-1 font-semibold text-brand-foreground">
        Search
      </span>
    </span>
  );
  const headline = (
    <div
      className={cn(
        "flex flex-1 flex-col gap-2 px-4",
        small ? "py-4" : hero === "full" ? "py-14" : "py-7",
        centred && "items-center text-center",
      )}
    >
      {words}
      {searchBox}
    </div>
  );

  // the headline and search box where the dealer placed them by hand
  const spots = heroPlacement(theme);
  const overText = spots.text !== "below";
  const overSearch = spots.search !== "below";
  const at = (spot: HeroSpot, children: React.ReactNode) => (
    <div
      className={cn(
        "absolute flex max-w-[90%] flex-col gap-2",
        HERO_SPOT_PREVIEW[spot],
        HERO_ALIGN[spot],
      )}
    >
      {children}
    </div>
  );
  const placedArea = (
    <div className={cn("relative w-full", small ? "h-40" : "h-60")}>
      {overText && overSearch && spots.together ? (
        at(
          spots.text as HeroSpot,
          <>
            {words}
            {searchBox}
          </>,
        )
      ) : (
        <>
          {overText && at(spots.text as HeroSpot, words)}
          {overSearch && at(spots.search as HeroSpot, searchBox)}
        </>
      )}
    </div>
  );

  return (
    <div
      ref={root}
      role="group"
      aria-label="Preview of your site"
      style={style}
      className={cn(
        "overflow-hidden rounded-xl border bg-background text-sm text-foreground xl:[zoom:1.3] 2xl:[zoom:1.5]",
        FONTS[theme.font],
        siteClasses({ ...theme, headerStyle: "standard", motion: "off" }, dark),
        // stays in the site's own colours inside a dark admin
        !dark && "light",
      )}
    >
      {theme.topBar === "show" && barItems.length > 0 && (
        <div
          data-part="bar"
          className={cn(
            "flex flex-wrap gap-x-4 bg-brand px-4 py-1 text-[0.65rem] text-brand-foreground dark:bg-site-secondary dark:text-site-secondary-foreground",
            BAR_ALIGN[theme.topBarAlign],
          )}
        >
          {barItems.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      )}
      {theme.headerStyle !== "overlay" && menu}
      <div
        data-part="hero"
        className={cn(
          "relative isolate flex",
          stacked && "flex-col",
          photoTop
            ? "bg-neutral-700 text-white"
            : "bg-brand text-brand-foreground dark:bg-background dark:text-foreground",
        )}
      >
        {photoTop && heroUrl && (
          <img
            src={heroUrl}
            alt=""
            width={480}
            height={270}
            style={position}
            className="absolute inset-0 -z-20 size-full object-cover"
          />
        )}
        {photoTop && (
          <span
            aria-hidden
            style={tint === undefined ? undefined : { opacity: tint / 100 }}
            className={cn(
              "absolute inset-0 -z-10",
              theme.heroTint === "brand"
                ? "bg-[color-mix(in_oklab,var(--brand)_55%,black)] opacity-85"
                : "bg-black opacity-60",
            )}
          />
        )}
        {theme.headerStyle === "overlay" && menu}
        {spots.placed ? placedArea : headline}
        {hero === "halves" && heroUrl ? (
          <img
            src={heroUrl}
            alt=""
            width={480}
            height={270}
            style={position}
            className="w-1/2 object-cover"
          />
        ) : (
          hero === "halves" && <Photo className="w-1/2" />
        )}
      </div>

      {spots.placed && (!overText || !overSearch) && (
        <div className="flex flex-col gap-2 bg-background px-4 py-3 text-foreground">
          {!overText && words}
          {!overSearch && searchBox}
        </div>
      )}

      <div
        data-part="cards"
        style={surface(0).style}
        className={cn(
          "flex flex-col gap-3 px-4",
          SPACING[theme.spacing],
          surface(0).className,
        )}
      >
        <h2 data-heading className="text-lg font-semibold">
          <span
            aria-hidden
            data-heading-bar
            className="mb-2 block h-1 w-10 rounded-full bg-site-accent"
          />
          Featured cars
        </h2>
        <div
          className={cn(
            "grid gap-2",
            theme.cardLayout === "list"
              ? "grid-cols-2"
              : COLUMNS[theme.columns],
          )}
        >
          {Array.from({ length: cards }, (_, index) => (
            <SampleCard key={index} theme={theme} />
          ))}
        </div>
      </div>

      {theme.sectionStyle !== "plain" && (
        <div
          data-part="band"
          style={surface(1).style}
          className={cn(
            "bg-muted px-4 text-xs",
            surface(1).className,
            SPACING[theme.spacing],
            theme.sectionStyle === "slanted" &&
              "[clip-path:polygon(0_12px,100%_0,100%_calc(100%-12px),0_100%)]",
          )}
        >
          <p className="font-semibold">About us</p>
          <p className="text-muted-foreground">A coloured band.</p>
        </div>
      )}

      {(() => {
        const showMap = previewHasMap;
        const details = theme.visitContent !== "map";
        const beside =
          details &&
          (theme.visitMapPlace === "left" || theme.visitMapPlace === "right");
        const mapFirst =
          theme.visitMapPlace === "left" || theme.visitMapPlace === "top";
        const full = showMap && !beside && theme.visitMapSize === "full";
        // the address strip, when it is on, is the top edge of the map
        const mapBox = showMap && (
          <span
            className={cn(
              "flex flex-col overflow-hidden",
              beside ? "flex-1" : "w-full",
              full ? "-mx-4 w-auto" : "rounded border",
            )}
          >
            {theme.footerAddressBar === "show" && (
              <span
                style={FOOTER_TONES[theme.footerTone]}
                className="bg-site-secondary px-2 py-1 text-[0.6rem] font-semibold text-site-secondary-foreground"
              >
                We are located at your address
              </span>
            )}
            <span
              className={cn(
                "flex items-center justify-center bg-[linear-gradient(135deg,var(--muted),var(--border))] text-[0.65rem] text-muted-foreground",
                beside ? "min-h-20 flex-1" : "h-16",
              )}
            >
              Map
            </span>
          </span>
        );
        const detailsBox = details && (
          <span className="flex flex-1 flex-col gap-0.5 rounded border bg-card p-2">
            <span>Your address</span>
            {theme.visitContent !== "mapAddress" && (
              <span className="text-muted-foreground">Mon 9 to 5</span>
            )}
          </span>
        );
        return (
          <div
            data-part="visit"
            style={surface(2).style}
            className={cn(
              "flex flex-col gap-2 border-t px-4 py-4 text-xs",
              surface(2).className,
            )}
          >
            <p className="font-semibold">Visit us</p>
            <div
              className={cn(
                "flex gap-2",
                !beside && "flex-col",
                !beside && theme.visitMapSize === "normal" && "mx-auto w-2/3",
              )}
            >
              {mapFirst && mapBox}
              {detailsBox}
              {!mapFirst && mapBox}
            </div>
          </div>
        );
      })()}

      <div
        data-part="filters"
        className="flex flex-col gap-2 border-t px-4 py-4 text-xs"
      >
        <p className="font-semibold">Inventory page</p>
        <div
          className={cn(
            "flex gap-3",
            theme.filterPlace === "top" && "flex-col",
            theme.filterPlace === "right" && "flex-row-reverse",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 flex-col gap-1.5",
              theme.filterPlace === "top" ? "w-full" : "w-32",
              theme.filterStyle === "card" &&
                "self-start rounded-lg border bg-card p-2 shadow-sm",
            )}
          >
            <p className="font-semibold">Filters</p>
            <div
              className={cn(
                "flex flex-col gap-1",
                theme.filterStyle === "boxes"
                  ? "rounded border bg-card p-1.5"
                  : "border-t pt-1",
              )}
            >
              <p className="font-medium">Make</p>
              <div
                className={
                  theme.filterStyle === "chips"
                    ? "flex flex-wrap gap-1"
                    : "flex flex-col gap-1"
                }
              >
                {["Honda", "Nissan", "Toyota"].map((make, index) =>
                  theme.filterStyle === "chips" ? (
                    <span
                      key={make}
                      className={cn(
                        "rounded-full border px-2 py-0.5",
                        index === 0 &&
                          "border-brand bg-brand font-semibold text-brand-foreground",
                      )}
                    >
                      {make}
                    </span>
                  ) : (
                    <span key={make} className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "size-3 rounded-sm border",
                          index === 0 && "bg-foreground",
                        )}
                      />
                      {make}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2">
            <Photo className="aspect-[4/3] rounded" />
            <Photo className="aspect-[4/3] rounded" />
          </div>
        </div>
      </div>

      <div data-part="footer" style={FOOTER_TONES[theme.footerTone]}>
        {theme.footerAddressBar === "show" && !previewHasMap && (
          <p className="bg-site-secondary px-4 py-1.5 text-center text-xs font-semibold text-site-secondary-foreground">
            We are located at your address
          </p>
        )}
        <div
          className={cn(
            "flex gap-4 border-t-4 border-brand bg-site-secondary px-4 py-3 text-xs text-site-secondary-foreground",
            theme.footerStyle === "centered" &&
              "flex-col items-center text-center",
            theme.footerStyle === "minimal" && "items-center justify-between",
            theme.footerStyle === "columns" && "justify-between",
            theme.footerStyle === "four" && "justify-between",
          )}
        >
          {theme.footerStyle === "four" ? (
            <>
              {["Explore", "More"].map((title) => (
                <div key={title}>
                  <p className="mb-1 border-b-2 border-site-accent pb-0.5 font-semibold uppercase">
                    {title}
                  </p>
                  <p className="opacity-75">Link</p>
                  <p className="opacity-75">Link</p>
                </div>
              ))}
              {theme.footerHours === "show" && (
                <div>
                  <p className="mb-1 border-b-2 border-site-accent pb-0.5 font-semibold uppercase">
                    Hours
                  </p>
                  <p className="opacity-75">Mon 9 to 5</p>
                  <p className="opacity-75">Sun closed</p>
                </div>
              )}
              <div>
                <p className="mb-1 border-b-2 border-site-accent pb-0.5 font-semibold uppercase">
                  Contact
                </p>
                <p className="opacity-75">Address</p>
                <p className="opacity-75">Phone</p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="font-semibold">Your dealership</p>
                {theme.footerStyle !== "minimal" && (
                  <p className="opacity-75">Address · Phone</p>
                )}
                {theme.footerSocials !== "hide" && (
                  <p className="mt-1 flex gap-1 opacity-75">
                    {(["instagram", "facebook", "youtube"] as const).map(
                      (network) => (
                        <span
                          key={network}
                          className={cn(
                            "flex size-5 items-center justify-center rounded-full",
                            theme.footerSocials === "buttons" && "border",
                          )}
                        >
                          <SocialIcon network={network} className="size-3" />
                        </span>
                      ),
                    )}
                  </p>
                )}
              </div>
              {theme.footerHours === "show" && (
                <p className="opacity-75">Mon 9 to 5 · Sun closed</p>
              )}
              <p className="opacity-75">Inventory · Contact · Privacy</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
