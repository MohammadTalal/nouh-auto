import Link from "next/link";
import type { CSSProperties } from "react";
import { HoursTable } from "@/components/site/HoursTable";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { siteNavItems } from "@/lib/inventory/links";
import { PLATFORM_CREDIT } from "@/lib/site/platform";
import { currentYear } from "@/lib/site/year";
import { isDealerAssetPath } from "@/lib/storage/paths";
import { publicFileUrl } from "@/lib/storage/urls";
import { cn } from "@/lib/utils";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  googleBusiness: "Google",
};

// The footer's colours are the "secondary" pair. A different tone swaps what
// that pair means inside the footer, so every class below keeps working.
const TONES: Record<DealerPublic["theme"]["footerTone"], CSSProperties> = {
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

const soft = "text-site-secondary-foreground/75";
const linkClass = cn(
  "flex min-h-11 items-center hover:text-site-secondary-foreground hover:underline",
  soft,
);

// a column heading with a short line in the accent colour under it
function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 border-b border-site-secondary-foreground/15 text-sm font-semibold tracking-[0.2em] uppercase">
      <span className="-mb-px inline-block border-b-2 border-site-accent pb-2">
        {children}
      </span>
    </h2>
  );
}

// built only from the dealer's settings: layout, colour and what it shows are their choice
export async function SiteFooter({ dealer }: { dealer: DealerPublic }) {
  const { theme } = dealer;
  const year = await currentYear();
  const style = theme.footerStyle;
  const centered = style === "centered";
  const address = [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ].filter(Boolean);
  const socials =
    theme.footerSocials === "hide"
      ? []
      : Object.entries(dealer.socials).filter(
          (entry): entry is [string, string] =>
            typeof entry[1] === "string" && entry[1].startsWith("https://"),
        );
  const links = [
    ...siteNavItems(dealer),
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ];
  const showHours = theme.footerHours === "show" && dealer.hours.length > 0;
  const badges = (theme.footerBadges ?? []).flatMap((badge) => {
    const url = isDealerAssetPath(badge.path, dealer.id, "seal")
      ? publicFileUrl("dealer-assets", badge.path)
      : null;
    return url ? [{ url, name: badge.name }] : [];
  });

  const navLinks = (items: typeof links, className: string) => (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <Link prefetch={false} href={item.href} className={linkClass}>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  const socialLinks = socials.length > 0 && (
    <ul
      className={cn(
        "flex flex-wrap",
        theme.footerSocials === "buttons" ? "gap-2 pt-2" : "gap-x-4",
        centered && "justify-center",
      )}
    >
      {socials.map(([key, url]) => (
        <li key={key}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={
              theme.footerSocials === "buttons"
                ? "flex min-h-11 items-center rounded-full border border-site-secondary-foreground/30 px-4 text-sm hover:bg-site-secondary-foreground/10"
                : linkClass
            }
          >
            {SOCIAL_LABELS[key] ?? key}
          </a>
        </li>
      ))}
    </ul>
  );

  const contact = (
    <>
      {address.map((line) => (
        <p key={line} className={soft}>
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
    </>
  );

  const hours = showHours && (
    // the table's lines take the footer's own colour
    <div className="[&_tr]:border-site-secondary-foreground/15">
      <HoursTable dealer={dealer} />
    </div>
  );

  const half = Math.ceil(links.length / 2);

  return (
    <>
      {theme.footerAddressBar === "show" && address.length > 0 && (
        <p
          style={TONES[theme.footerTone]}
          className="bg-site-secondary px-4 py-3 text-center font-semibold text-site-secondary-foreground"
        >
          We are located at {address.join(", ")}
        </p>
      )}

      <footer
        style={TONES[theme.footerTone]}
        className="border-t-4 border-brand bg-site-secondary text-site-secondary-foreground"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12">
          {style === "four" ? (
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              <nav aria-label="Footer">
                <Heading>Explore</Heading>
                {navLinks(links.slice(0, half), "flex flex-col")}
              </nav>
              <nav aria-label="Footer, more">
                <Heading>More</Heading>
                {navLinks(links.slice(half), "flex flex-col")}
              </nav>
              {hours && (
                <div>
                  <Heading>Hours</Heading>
                  {hours}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <Heading>Contact</Heading>
                <p className="font-semibold">{dealer.name}</p>
                {contact}
                {dealer.email && (
                  <a
                    href={`mailto:${dealer.email}`}
                    className={cn(linkClass, "break-all")}
                  >
                    {dealer.email}
                  </a>
                )}
                {socialLinks}
              </div>
            </div>
          ) : style === "minimal" ? (
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-x-6">
                <p className="text-lg font-bold">{dealer.name}</p>
                {dealer.phone && (
                  <a
                    href={telHref(dealer.phone)}
                    className="flex min-h-11 items-center font-semibold hover:underline"
                  >
                    {dealer.phone}
                  </a>
                )}
              </div>
              <nav aria-label="Footer">
                {navLinks(links, "flex flex-wrap gap-x-5 text-sm")}
              </nav>
            </div>
          ) : (
            <div
              className={cn(
                "grid gap-8",
                centered
                  ? "justify-items-center text-center"
                  : hours
                    ? "md:grid-cols-[2fr_2fr_3fr]"
                    : "md:grid-cols-[2fr_3fr]",
              )}
            >
              <div
                className={cn(
                  "flex flex-col gap-1",
                  centered && "items-center",
                )}
              >
                <p className="text-xl font-bold">{dealer.name}</p>
                {contact}
                {socialLinks}
              </div>
              {hours && <div className="w-full max-w-sm">{hours}</div>}
              <nav aria-label="Footer">
                {navLinks(
                  links,
                  centered
                    ? "flex flex-wrap justify-center gap-x-6"
                    : "grid grid-cols-2 content-start gap-x-6 sm:grid-cols-3",
                )}
              </nav>
            </div>
          )}

          {style === "minimal" && (hours || socialLinks) && (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              {hours && <div className="w-full max-w-sm">{hours}</div>}
              {socialLinks}
            </div>
          )}

          {badges.length > 0 && (
            <ul className="flex flex-wrap items-center justify-center gap-4">
              {badges.map((badge) => (
                <li key={badge.url}>
                  <img
                    src={badge.url}
                    alt={badge.name}
                    width={160}
                    height={64}
                    loading="lazy"
                    className="h-16 w-auto max-w-40 object-contain"
                  />
                </li>
              ))}
            </ul>
          )}

          {dealer.registrationNote && (
            <p
              className={cn(
                "border-t border-site-secondary-foreground/15 pt-4 text-sm text-site-secondary-foreground/65",
                centered && "text-center",
              )}
            >
              {dealer.registrationNote}
            </p>
          )}

          <div
            className={cn(
              "flex flex-wrap items-center gap-x-2 border-t border-site-secondary-foreground/15 pt-2 text-sm text-site-secondary-foreground/75",
              centered ? "justify-center text-center" : "justify-center",
            )}
          >
            <span>
              © {year} {dealer.name}. All rights reserved.
            </span>
            {[
              { href: "/privacy", label: "Privacy Policy" },
              { href: "/terms", label: "Terms & Conditions" },
              { href: "/sitemap.xml", label: "Site Map" },
            ].map((item) => (
              <span key={item.href} className="flex items-center gap-x-2">
                <Link
                  prefetch={false}
                  href={item.href}
                  className="inline-flex min-h-11 items-center hover:underline"
                >
                  {item.label}
                </Link>
                <span aria-hidden>|</span>
              </span>
            ))}
            <a
              href={PLATFORM_CREDIT.url}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center hover:underline"
            >
              Powered by {PLATFORM_CREDIT.name}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
