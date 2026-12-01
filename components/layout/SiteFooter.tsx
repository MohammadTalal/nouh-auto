import Link from "next/link";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  googleBusiness: "Google",
};

const linkClass =
  "flex min-h-11 items-center text-site-secondary-foreground/75 hover:text-site-secondary-foreground hover:underline";

// the footer in the dealer's secondary colour, with a line in the main colour on top
export function SiteFooter({ dealer }: { dealer: DealerPublic }) {
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ].filter(Boolean);
  const centered = dealer.theme.footerStyle === "centered";
  const socials = Object.entries(dealer.socials).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].startsWith("https://"),
  );

  return (
    <footer className="border-t-4 border-brand bg-site-secondary text-site-secondary-foreground">
      <div
        className={cn(
          "mx-auto grid max-w-7xl gap-8 px-4 py-12",
          centered
            ? "justify-items-center text-center"
            : "md:grid-cols-[2fr_3fr]",
        )}
      >
        <div className={cn("flex flex-col gap-1", centered && "items-center")}>
          <p className="text-xl font-bold">{dealer.name}</p>
          {address.map((line) => (
            <p key={line} className="text-site-secondary-foreground/75">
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
            <ul
              className={cn(
                "flex flex-wrap gap-x-4",
                centered && "justify-center",
              )}
            >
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
          className={
            centered
              ? "flex flex-wrap justify-center gap-x-6"
              : "grid grid-cols-2 content-start gap-x-6 sm:grid-cols-3"
          }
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
          <p className="border-t border-site-secondary-foreground/15 pt-4 text-sm text-site-secondary-foreground/65 md:col-span-2">
            {dealer.registrationNote}
          </p>
        )}
      </div>
    </footer>
  );
}
