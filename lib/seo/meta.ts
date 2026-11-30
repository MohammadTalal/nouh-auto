import type { Metadata } from "next";
import type { DealerPublic } from "@/lib/db/models";

export type PageMeta = {
  title: string;
  description: string;
  // leave out when the page prints its own canonical link (the inventory lists)
  path?: string;
  image?: string | null;
};

// "https://dealer.ca"; canonical URLs always use the primary hostname (SPEC 16)
export function dealerOrigin(dealer: DealerPublic): string | null {
  const host = dealer.primaryHostname;
  if (!host) return null;
  return `${host.endsWith("localhost") ? "http" : "https"}://${host}`;
}

// "Toronto, ON", or just the part that is set
export function cityLine(dealer: DealerPublic): string {
  return [dealer.city, dealer.province].filter(Boolean).join(", ");
}

// "in Toronto" when the city is known, otherwise nothing
export const inCity = (dealer: DealerPublic) =>
  dealer.city ? ` in ${dealer.city}` : "";

// title, description, canonical and share tags for one public page
export function buildMetadata(dealer: DealerPublic, page: PageMeta): Metadata {
  const origin = dealerOrigin(dealer);
  const url =
    origin && page.path !== undefined ? `${origin}${page.path}` : undefined;
  const image = page.image ?? dealer.heroImageUrl ?? dealer.logoUrl;
  const description = page.description
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);

  return {
    title: { absolute: page.title },
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      title: page.title,
      description,
      url,
      siteName: dealer.name,
      type: "website",
      locale: "en_CA",
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}
