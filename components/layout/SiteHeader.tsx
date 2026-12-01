import { MapPin, Menu, Phone } from "lucide-react";
import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";

// built only from the dealer's settings; no dealer text lives in code
export function SiteHeader({ dealer }: { dealer: DealerPublic }) {
  const items = siteNavItems(dealer);
  const place = [dealer.addressLine, dealer.city].filter(Boolean).join(", ");
  // on wide screens: logo in the middle, menu on a second row
  const centered = dealer.theme.headerStyle === "centered";

  return (
    <>
      {dealer.theme.topBar === "show" && (place || dealer.phone) && (
        <div className="bg-brand text-sm text-brand-foreground dark:border-b dark:bg-site-secondary dark:text-site-secondary-foreground">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
            {place && (
              <p className="flex min-w-0 items-center gap-1.5">
                <MapPin aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{place}</span>
              </p>
            )}
            {dealer.phone && (
              <a
                href={telHref(dealer.phone)}
                className="ml-auto hidden shrink-0 items-center gap-1.5 font-semibold sm:flex"
              >
                <Phone aria-hidden className="size-4" />
                {dealer.phone}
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
