import type { CSSProperties } from "react";
import {
  paletteVars,
  RADIUS_REM,
  readableOn,
  type Palette,
} from "@/lib/theme/palette";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/validation/dealer-settings";

const FONTS: Record<Theme["font"], string> = {
  sans: "font-sans",
  serif: "font-serif",
  rounded: "font-rounded",
};
const CARDS: Record<Theme["cardStyle"], string> = {
  outline: "border bg-card",
  shadow: "bg-card shadow-md ring-1 ring-foreground/5",
  flat: "bg-muted",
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

type Props = {
  theme: Theme;
  foreground: string;
  logoUrl: string | null;
};

// a small copy of the public site, drawn with the colours and look being edited
export function ThemePreview({ theme, foreground, logoUrl }: Props) {
  const { vars, dark } = paletteVars(theme);
  const heading = theme.headingFont ?? (dark ? "display" : "match");
  const style = {
    ...vars,
    "--brand": theme.brand,
    "--brand-foreground": foreground,
    "--radius": RADIUS_REM[theme.radius],
  } as CSSProperties;
  const centered = theme.heroLayout === "centered";
  const compact = theme.heroLayout === "compact";

  return (
    <div
      role="group"
      aria-label="Preview of your site"
      style={style}
      className={cn(
        "overflow-hidden rounded-xl border bg-background text-sm text-foreground",
        FONTS[theme.font],
        heading !== "match" && `heading-${heading}`,
        dark && "dark style-dark",
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b bg-background px-4 py-2">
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
        <span className="hidden gap-3 text-xs sm:flex">
          <span>Inventory</span>
          <span>Financing</span>
          <span>Contact</span>
        </span>
        <span className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground">
          Call us
        </span>
      </div>

      <div
        className={cn(
          "flex flex-col gap-2 bg-brand px-4 text-brand-foreground dark:bg-background dark:text-foreground",
          compact ? "py-4" : "py-7",
          centered && "items-center text-center",
        )}
      >
        <h2
          className={cn(
            "leading-tight font-bold",
            compact ? "text-xl" : "text-3xl",
          )}
        >
          Find your next car
        </h2>
        <p className="opacity-90">Quality used cars at fair prices.</p>
      </div>

      <div className="flex flex-col gap-3 p-4">
        <h2 className="text-lg font-semibold">
          <span
            aria-hidden
            className="mb-2 block h-1 w-10 rounded-full bg-site-accent"
          />
          Featured cars
        </h2>
        <div
          className={cn(
            "flex max-w-xs flex-col gap-2 overflow-hidden rounded-lg p-3",
            CARDS[theme.cardStyle],
          )}
        >
          <h3 className="font-semibold">2021 Sample Car</h3>
          <p className="text-xs text-muted-foreground">45,000 km · Automatic</p>
          <p className="text-lg font-bold">$19,995</p>
          <div className="flex gap-2">
            <span className="flex-1 rounded-md bg-brand px-3 py-2 text-center text-xs font-semibold text-brand-foreground">
              View details
            </span>
            <span className="flex-1 rounded-md border bg-background px-3 py-2 text-center text-xs">
              Test drive
            </span>
          </div>
        </div>
      </div>

      <div className="border-t-4 border-brand bg-site-secondary px-4 py-3 text-xs text-site-secondary-foreground">
        <p className="font-semibold">Footer</p>
        <p className="opacity-75">Address · Phone · Hours</p>
      </div>
    </div>
  );
}
