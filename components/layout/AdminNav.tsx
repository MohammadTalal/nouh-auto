"use client";

import {
  ChartColumn,
  Car,
  Contact,
  FileText,
  Inbox,
  Receipt,
  Settings,
  Star,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { tone, type ToneName } from "@/lib/admin/colours";
import { cn } from "@/lib/utils";

// each section has its own colour (SPEC 20.1)
const ITEMS: Array<{
  href: string;
  label: string;
  icon: typeof Car;
  colour: ToneName;
}> = [
  { href: "/admin/inventory", label: "Inventory", icon: Car, colour: "blue" },
  { href: "/admin/leads", label: "Leads", icon: Inbox, colour: "amber" },
  {
    href: "/admin/reviews",
    label: "Reviews",
    icon: Star,
    colour: "amber",
  },
  {
    href: "/admin/customers",
    label: "Customers",
    icon: Contact,
    colour: "teal",
  },
  { href: "/admin/sales", label: "Deals", icon: Receipt, colour: "green" },
  {
    href: "/admin/analytics",
    label: "Analytics",
    icon: ChartColumn,
    colour: "purple",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: Settings,
    colour: "gray",
  },
  { href: "/admin/content", label: "Content", icon: FileText, colour: "gray" },
  { href: "/admin/team", label: "Team", icon: Users, colour: "gray" },
];

// sidebar links on a computer, bottom tab bar on a phone
export function AdminNav({ newLeads }: { newLeads: number }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-20 flex overflow-x-auto border-t bg-background md:static md:overflow-visible md:flex-col md:gap-1 md:border-t-0 md:p-3"
    >
      {ITEMS.map(({ href, label, icon: Icon, colour }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const { text, soft } = tone(colour);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-14 min-w-16 flex-1 shrink-0 flex-col items-center justify-center gap-1 text-[11px] leading-tight md:h-11 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3 md:text-sm",
              active
                ? cn("font-semibold", text, soft)
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon aria-hidden className={cn("size-5", text)} />
            {label}
            {href === "/admin/leads" && newLeads > 0 && (
              <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-foreground px-1.5 text-[11px] leading-4 font-semibold text-background md:static md:ml-auto md:px-2 md:py-0.5 md:text-xs">
                <span className="sr-only">New leads: </span>
                {newLeads}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
