import { Mail, MapPin, Menu, Phone } from "lucide-react";
import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import type { NavEntry } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";
import { PhoneNav, SiteNav } from "./SiteNav";

// a link that opens the dealer's address in a maps app (no embed, no script)
export const mapsSearchUrl = (dealer: DealerPublic) => {
  const address = [
    dealer.addressLine,
    dealer.city,
    dealer.province,
    dealer.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  return address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;
};

// The Classic header (SPEC 27.1): a band with the logo and the dealer's phone,
// email and address, then a menu bar whose last item is a slanted tab.
// Everything shown comes from the dealer's own settings.
export function ClassicHeader({
  dealer,
  entries,
  strip,
}: {
  dealer: DealerPublic;
  entries: NavEntry[];
  // the thin line of text above the band, when the dealer has one
  strip: React.ReactNode;
}) {
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  const maps = mapsSearchUrl(dealer);
  const blocks = [
    dealer.phone && {
      icon: Phone,
      label: "Phone",
      value: dealer.phone,
      href: telHref(dealer.phone),
    },
    dealer.email && {
      icon: Mail,
      label: "Email",
      value: dealer.email,
      href: `mailto:${dealer.email}`,
    },
    address && { icon: MapPin, label: "Address", value: address, href: maps },
  ].filter(Boolean) as Array<{
    icon: typeof Phone;
    label: string;
    value: string;
    href: string | null;
  }>;

  return (
    <>
      {strip}
      <div
        data-classic-band
        className="bg-site-secondary text-site-secondary-foreground"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-4 lg:flex-row lg:justify-between">
          <Link
            prefetch={false}
            href="/"
            className="flex min-h-11 items-center"
          >
            {dealer.logoUrl ? (
              <img
                src={dealer.logoUrl}
                alt={dealer.name}
                width={240}
                height={72}
                className="h-16 w-auto lg:h-[4.5rem]"
              />
            ) : (
              <span className="text-2xl font-bold">{dealer.name}</span>
            )}
          </Link>
          <ul className="hidden gap-10 lg:flex">
            {blocks.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex gap-3">
                <Icon aria-hidden className="mt-1 size-6 shrink-0 text-brand" />
                <div className="flex flex-col">
                  <span className="text-2xl font-bold text-brand">{label}</span>
                  {href ? (
                    <a
                      href={href}
                      className="max-w-56 text-sm hover:underline"
                      {...(href.startsWith("https://")
                        ? { target: "_blank", rel: "noopener" }
                        : {})}
                    >
                      {value}
                    </a>
                  ) : (
                    <span className="max-w-56 text-sm">{value}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <header
        data-classic-bar
        className="sticky top-0 z-30 border-b-4 border-brand bg-[color-mix(in_oklab,var(--site-secondary)_76%,white)] text-site-secondary-foreground"
      >
        <nav
          aria-label="Main"
          className="mx-auto hidden max-w-7xl items-center justify-center px-4 lg:flex"
        >
          <SiteNav entries={entries} classic />
        </nav>
        {/* on a phone: call, map and the menu as a row of large buttons */}
        <div className="grid grid-cols-3 divide-x divide-site-secondary-foreground/20 lg:hidden">
          {dealer.phone ? (
            <a
              href={telHref(dealer.phone)}
              aria-label={`Call ${dealer.phone}`}
              className="flex min-h-12 items-center justify-center"
            >
              <Phone aria-hidden className="size-5" />
            </a>
          ) : (
            <span />
          )}
          {maps ? (
            <a
              href={maps}
              target="_blank"
              rel="noopener"
              aria-label="Directions"
              className="flex min-h-12 items-center justify-center"
            >
              <MapPin aria-hidden className="size-5" />
            </a>
          ) : (
            <span />
          )}
          <details className="relative">
            <summary
              aria-label="Menu"
              className={cn(
                "flex min-h-12 cursor-pointer list-none items-center justify-center",
                "[&::-webkit-details-marker]:hidden",
              )}
            >
              <Menu aria-hidden className="size-5" />
            </summary>
            <nav
              aria-label="Main, phone"
              className="absolute right-0 mt-1 flex max-h-[70vh] w-64 flex-col overflow-y-auto rounded-lg border bg-background p-2 text-foreground shadow-lg"
            >
              <PhoneNav entries={entries} />
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
