import { Menu, Phone } from "lucide-react";
import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";

// built only from the dealer's settings; no dealer text lives in code
export function SiteHeader({ dealer }: { dealer: DealerPublic }) {
  const items = siteNavItems(dealer);

  return (
    <header className="sticky top-0 z-30 border-b bg-background">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2">
        <Link
          prefetch={false}
          href="/"
          className="flex min-h-11 items-center gap-2 font-semibold"
        >
          {dealer.logoUrl ? (
            <img
              src={dealer.logoUrl}
              alt={dealer.name}
              width={160}
              height={40}
              className="h-10 w-auto"
            />
          ) : (
            <span className="text-lg">{dealer.name}</span>
          )}
        </Link>

        <nav aria-label="Main" className="ml-auto hidden gap-1 xl:flex">
          {items.map((item) => (
            <Link
              prefetch={false}
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-muted"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {dealer.phone && (
          <a
            href={telHref(dealer.phone)}
            className="ml-auto flex min-h-11 items-center gap-2 rounded-md bg-brand px-3 text-sm font-medium text-brand-foreground xl:ml-0"
          >
            <Phone aria-hidden className="size-4" />
            <span className="sr-only sm:not-sr-only">{dealer.phone}</span>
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
            className="absolute right-0 mt-2 flex w-56 flex-col rounded-lg border bg-background p-2 shadow-lg"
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
  );
}
