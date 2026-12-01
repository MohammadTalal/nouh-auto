import { MapPin, Menu, Phone } from "lucide-react";
import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";

const BAR_ALIGN = {
  spread: "justify-between",
  left: "justify-start",
  center: "justify-center text-center",
  right: "justify-end",
} as const;

// built only from the dealer's settings; no dealer text lives in code
export function SiteHeader({ dealer }: { dealer: DealerPublic }) {
  const items = siteNavItems(dealer);
  const place = [dealer.addressLine, dealer.city].filter(Boolean).join(", ");
  // the thin bar above the menu: the dealer picks what it shows and where
  const { theme } = dealer;
  const barText = theme.topBarText;
  const barPlace =
    theme.topBarContent === "both" || theme.topBarContent === "address"
      ? place
      : "";
  const barPhone =
    theme.topBarContent === "both" || theme.topBarContent === "phone"
      ? dealer.phone
      : null;
  const showBar =
    theme.topBar === "show" && Boolean(barText || barPlace || barPhone);
  // on wide screens: logo in the middle, menu on a second row
  const centered = dealer.theme.headerStyle === "centered";

  return (
    <>
      {showBar && (
        <div className="bg-brand text-sm text-brand-foreground dark:border-b dark:bg-site-secondary dark:text-site-secondary-foreground">
          <div
            className={cn(
              "mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-1.5",
              BAR_ALIGN[theme.topBarAlign],
            )}
          >
            {barText && <p className="min-w-0">{barText}</p>}
            {barPlace && (
              <p className="flex min-w-0 items-center gap-1.5">
                <MapPin aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{barPlace}</span>
              </p>
            )}
            {barPhone && (
              <a
                href={telHref(barPhone)}
                className={cn(
                  "shrink-0 items-center gap-1.5 font-semibold",
                  // on a phone the Call button below already shows the number
                  barText || barPlace ? "hidden sm:flex" : "flex",
                )}
              >
                <Phone aria-hidden className="size-4" />
                {barPhone}
              </a>
            )}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b bg-background shadow-sm">
        <div
          className={cn(
            "mx-auto flex max-w-7xl items-center gap-4 px-4 py-2",
            centered && "xl:grid xl:grid-cols-[1fr_auto_1fr] xl:gap-y-1",
          )}
        >
          <Link
            prefetch={false}
            href="/"
            className={cn(
              "flex min-h-11 items-center gap-2 font-semibold",
              centered &&
                "xl:col-start-2 xl:row-start-1 xl:justify-self-center",
            )}
          >
            {dealer.logoUrl ? (
              <img
                src={dealer.logoUrl}
                alt={dealer.name}
                width={200}
                height={48}
                className="h-12 w-auto"
              />
            ) : (
              <span className="text-xl font-bold whitespace-nowrap">
                {dealer.name}
              </span>
            )}
          </Link>

          <nav
            aria-label="Main"
            className={cn(
              "ml-auto hidden xl:flex",
              centered &&
                "xl:col-span-3 xl:row-start-2 xl:ml-0 xl:justify-center",
            )}
          >
            {items.map((item) => (
              <Link
                prefetch={false}
                key={item.href}
                href={item.href}
                className="flex min-h-11 items-center border-b-2 border-transparent px-2.5 text-sm font-medium whitespace-nowrap hover:border-site-accent dark:text-[0.78rem] dark:tracking-wide dark:uppercase"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {dealer.phone && (
            <a
              href={telHref(dealer.phone)}
              className={cn(
                "btn-primary ml-auto flex min-h-11 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold whitespace-nowrap text-brand-foreground xl:ml-2",
                centered && "xl:col-start-3 xl:row-start-1 xl:justify-self-end",
              )}
            >
              <Phone aria-hidden className="size-4" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                {dealer.phone}
              </span>
              <span className="sm:hidden">Call</span>
            </a>
          )}

          <details className="relative xl:hidden">
            <summary
              aria-label="Menu"
              className="flex size-11 cursor-pointer list-none items-center justify-center rounded-md border [&::-webkit-details-marker]:hidden"
            >
              <Menu aria-hidden />
            </summary>
            <nav
              aria-label="Main, phone"
              className="absolute right-0 mt-2 flex w-60 flex-col rounded-lg border bg-background p-2 text-foreground shadow-lg"
            >
              {items.map((item) => (
                <Link
                  prefetch={false}
                  key={item.href}
                  href={item.href}
                  className="flex min-h-11 items-center rounded-md px-3 hover:bg-muted"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
