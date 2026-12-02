import "server-only";
import { headers } from "next/headers";
import type { DealerPublic } from "@/lib/db/models";
import { dealerOrigin } from "@/lib/seo/meta";
import { normalizeHost } from "./host";
import { lookupHost } from "./lookup";

// The address this request came in on, when it really is this dealer's; else
// the dealer's main address. A made-up Host header never reaches a link.
export async function requestOrigin(
  dealer: DealerPublic,
): Promise<string | null> {
  const host = ((await headers()).get("host") ?? "").trim().toLowerCase();
  // the lookup knows hosts without a port; the link keeps the port (local testing)
  const known = await lookupHost(normalizeHost(host));
  const fallback = !known && process.env.DEFAULT_DEALER_SLUG === dealer.slug;
  if (host && (known?.slug === dealer.slug || fallback)) {
    const local = host.startsWith("localhost") || host.includes(".localhost");
    return `${local ? "http" : "https"}://${host}`;
  }
  return dealerOrigin(dealer);
}
