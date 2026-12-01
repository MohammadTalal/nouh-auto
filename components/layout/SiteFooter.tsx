import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  googleBusiness: "Google",
};

const linkClass =
  "flex min-h-11 items-center text-background/80 hover:text-background hover:underline";

// a dark footer with a line in the dealer's colour on top
export function SiteFooter({ dealer }: { dealer: DealerPublic }) {
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ].filter(Boolean);
  const socials = Object.entries(dealer.socials).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].startsWith("https://"),
  );

  return (
    <footer className="border-t-4 border-brand bg-foreground text-background">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[2fr_3fr]">
        <div className="flex flex-col gap-1">
          <p className="text-xl font-bold">{dealer.name}</p>
          {address.map((line) => (
            <p key={line} className="text-background/80">
              {line}
            </p>
          ))}
          {dealer.phone && (
            <a
              href={telHref(dealer.phone)}
              className="flex min-h-11 items-center text-lg font-semibold hover:underline"
            >
              {dealer.phone}
            </a>
          )}
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-x-4">
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {SOCIAL_LABELS[key] ?? key}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 content-start gap-x-6 sm:grid-cols-3"
        >
          {[
            ...siteNavItems(dealer),
            { href: "/privacy", label: "Privacy" },
            { href: "/terms", label: "Terms" },
          ].map((item) => (
            <Link
              prefetch={false}
              key={item.href}
              href={item.href}
              className={linkClass}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {dealer.registrationNote && (
          <p className="border-t border-background/20 pt-4 text-sm text-background/70 md:col-span-2">
            {dealer.registrationNote}
          </p>
        )}
      </div>
    </footer>
  );
}
