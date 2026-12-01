import type { DealerPublic } from "@/lib/db/models";

export type NavItem = { href: string; label: string };

// the public menu: no link for a feature that is off (SPEC 12)
export function siteNavItems(dealer: DealerPublic): NavItem[] {
  const { features } = dealer;
  return [
    { href: "/inventory", label: "Inventory", show: true },
    { href: "/coming-soon", label: "Coming soon", show: features.comingSoon },
    { href: "/sold", label: "Sold", show: features.sold },
    {
      href: "/book-a-test-drive",
      label: "Book a test drive",
      show: features.testDrive,
    },
    { href: "/trade-in", label: "Trade-in", show: features.tradeIn },
    {
      href: "/payment-calculator",
      label: "Payment calculator",
      show: features.calculator,
    },
    { href: "/about", label: "About", show: features.about },
    { href: "/team", label: "Our team", show: features.team },
    { href: "/reviews", label: "Reviews", show: features.reviews },
    { href: "/contact", label: "Contact", show: true },
  ]
    .filter((item) => item.show)
    .map(({ href, label }) => ({ href, label }));
}

// "Apply for financing" goes to the dealer's own page when set, else to contact
export function financingHref(dealer: DealerPublic): string {
  const url = dealer.financingUrl;
  return dealer.features.financing && url?.startsWith("https://")
    ? url
    : "/contact";
}

export function vehicleTitle(vehicle: {
  year: number;
  make: string;
  model: string;
  trim: string | null;
}): string {
  return [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
    .filter(Boolean)
    .join(" ");
}
