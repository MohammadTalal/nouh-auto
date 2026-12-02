"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavEntry } from "@/lib/inventory/links";
import { cn } from "@/lib/utils";

const external = (href: string) => href.startsWith("https://");

function NavLink({
  href,
  className,
  current,
  children,
}: {
  href: string;
  className: string;
  current: boolean;
  children: React.ReactNode;
}) {
  if (external(href)) {
    return (
      <a href={href} target="_blank" rel="noopener" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link
      prefetch={false}
      href={href}
      aria-current={current ? "page" : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}

// The menu on wide screens (SPEC 27.1). A group opens on hover, and stays open
// while the keyboard is inside it; its first link still goes to its first page.
export function SiteNav({
  entries,
  classic = false,
}: {
  entries: NavEntry[];
  // the Classic header: capitals, the last item as a slanted tab
  classic?: boolean;
}) {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  const link = cn(
    "flex min-h-11 items-center gap-1 whitespace-nowrap px-2.5 text-sm font-medium",
    classic
      ? "px-4 font-semibold tracking-wide uppercase hover:text-brand aria-[current=page]:text-brand"
      : "border-b-2 border-transparent hover:border-site-accent aria-[current=page]:border-site-accent dark:text-[0.78rem] dark:tracking-wide dark:uppercase",
  );

  return (
    <>
      {entries.map((entry, at) => {
        const last = classic && at === entries.length - 1;
        if (!entry.items) {
          return (
            <NavLink
              key={entry.href}
              href={entry.href}
              current={isCurrent(entry.href)}
              className={cn(
                link,
                last &&
                  "ml-2 bg-brand px-6 text-brand-foreground [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)] hover:text-brand-foreground aria-[current=page]:text-brand-foreground",
              )}
            >
              {entry.label}
            </NavLink>
          );
        }
        const open = entry.items.some((item) => isCurrent(item.href));
        return (
          <div key={entry.label} className="group relative">
            <NavLink href={entry.href} current={open} className={link}>
              {entry.label}
              <ChevronDown
                aria-hidden
                className="size-4 transition-transform group-focus-within:rotate-180 group-hover:rotate-180"
              />
            </NavLink>
            <ul
              aria-label={entry.label}
              className="invisible absolute top-full left-0 z-40 min-w-52 rounded-b-md border bg-background py-1 text-foreground opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
            >
              {entry.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    href={item.href}
                    current={isCurrent(item.href)}
                    className="flex min-h-11 items-center px-4 text-sm whitespace-nowrap hover:bg-muted aria-[current=page]:font-semibold"
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}

// the same menu on a phone: groups as headings with their pages under them
export function PhoneNav({ entries }: { entries: NavEntry[] }) {
  return (
    <>
      {entries.map((entry) =>
        entry.items ? (
          <div key={entry.label} className="flex flex-col">
            <p className="px-3 pt-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {entry.label}
            </p>
            {entry.items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                current={false}
                className="flex min-h-11 items-center rounded-md px-5 hover:bg-muted"
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        ) : (
          <NavLink
            key={entry.href}
            href={entry.href}
            current={false}
            className="flex min-h-11 items-center rounded-md px-3 hover:bg-muted"
          >
            {entry.label}
          </NavLink>
        ),
      )}
    </>
  );
}
