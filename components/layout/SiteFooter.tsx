import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";

export function SiteFooter({ dealer }: { dealer: DealerPublic }) {
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ].filter(Boolean);

  return (
    <footer className="mt-12 border-t bg-muted/40">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold">{dealer.name}</p>
          {address.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {dealer.phone && (
            <a
              href={telHref(dealer.phone)}
              className="flex min-h-11 items-center underline"
            >
              {dealer.phone}
            </a>
          )}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 content-start">
          {[
            ...siteNavItems(dealer),
            { href: "/privacy", label: "Privacy" },
            { href: "/terms", label: "Terms" },
          ].map((item) => (
            <Link
              prefetch={false}
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {dealer.registrationNote && (
          <p className="text-xs text-muted-foreground sm:col-span-2">
            {dealer.registrationNote}
          </p>
        )}
      </div>
    </footer>
  );
}
