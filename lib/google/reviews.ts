import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { parseGoogleReviews, type GoogleReviews } from "./parse";

const FIELDS = "rating,userRatingCount,googleMapsUri,reviews";
const WAIT_MS = 4000;
const GOOGLE = "https://places.googleapis.com";
// the browser tests point this at a local stand-in for Google; only a
// local address is accepted, so the key can never go anywhere else
const local = process.env.GOOGLE_PLACES_BASE_URL ?? "";
const BASE = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(local)
  ? local
  : GOOGLE;

// One call to Google, kept for a day per dealer (SPEC 26.2, Talal's choice).
// It throws on any failure, so a failure is never kept.
async function fetchReviews(
  dealerId: string,
  placeId: string,
): Promise<GoogleReviews> {
  "use cache";
  cacheLife("days");
  cacheTag(`dealer:${dealerId}:google-reviews`);
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("no key");
  const response = await fetch(
    `${BASE}/v1/places/${encodeURIComponent(placeId)}`,
    {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) throw new Error(`status ${response.status}`);
  const reviews = parseGoogleReviews(await response.json());
  if (!reviews) throw new Error("unexpected answer");
  return reviews;
}

// the dealer's Google reviews, or null when there are none to show
export async function getGoogleReviews(dealer: {
  id: string;
  googlePlaceId: string | null;
}): Promise<GoogleReviews | null> {
  if (!dealer.googlePlaceId || !process.env.GOOGLE_PLACES_API_KEY) return null;
  try {
    // the page never waits more than a few seconds for Google
    const reviews = await Promise.race([
      fetchReviews(dealer.id, dealer.googlePlaceId),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("too slow")), WAIT_MS),
      ),
    ]);
    return reviews.reviews.length > 0 ? reviews : null;
  } catch (cause) {
    // only the dealer id and the reason: nothing from the reviews
    const reason = cause instanceof Error ? cause.message : "unknown";
    console.error(`Google reviews for dealer ${dealer.id}: ${reason}`);
    return null;
  }
}
