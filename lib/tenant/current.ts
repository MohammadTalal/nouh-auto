import "server-only";
import { headers } from "next/headers";

export const DEALER_SLUG_HEADER = "x-dealer-slug";

// the dealer for this request, as set by proxy.ts from the hostname
export async function currentDealerSlug(): Promise<string> {
  const slug = (await headers()).get(DEALER_SLUG_HEADER);
  if (!slug) throw new Error("No dealer on this request");
  return slug;
}
