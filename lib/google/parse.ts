// Reads Google's Place Details answer for the reviews (SPEC 26). Pure.
import { z } from "zod";

const https = z
  .string()
  .refine((value) => value.startsWith("https://") && URL.canParse(value));

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  text: z.object({ text: z.string() }).optional(),
  relativePublishTimeDescription: z.string().optional(),
  googleMapsUri: https.optional(),
  authorAttribution: z
    .object({
      displayName: z.string(),
      uri: https.optional(),
      photoUri: https.optional(),
    })
    .optional(),
});

const placeSchema = z.object({
  rating: z.number().min(1).max(5).optional(),
  userRatingCount: z.number().int().min(0).optional(),
  googleMapsUri: https.optional(),
  reviews: z.array(z.unknown()).optional(),
});

export type GoogleReview = {
  author: string;
  authorUrl: string | null;
  photoUrl: string | null;
  rating: number;
  text: string;
  when: string;
  url: string | null;
};

export type GoogleReviews = {
  rating: number | null;
  count: number;
  placeUrl: string | null;
  reviews: GoogleReview[];
};

// what we show from Google's answer; null when it is not a place we can use
export function parseGoogleReviews(body: unknown): GoogleReviews | null {
  const place = placeSchema.safeParse(body);
  if (!place.success) return null;
  // a review that does not match is skipped, the others still show
  const reviews = (place.data.reviews ?? []).flatMap((raw) => {
    const review = reviewSchema.safeParse(raw);
    if (!review.success || !review.data.authorAttribution) return [];
    const { authorAttribution: author, ...rest } = review.data;
    return [
      {
        author: author.displayName,
        authorUrl: author.uri ?? null,
        photoUrl: author.photoUri ?? null,
        rating: Math.round(rest.rating),
        text: rest.text?.text.trim() ?? "",
        when: rest.relativePublishTimeDescription ?? "",
        url: rest.googleMapsUri ?? null,
      },
    ];
  });
  return {
    rating: place.data.rating ?? null,
    count: place.data.userRatingCount ?? 0,
    placeUrl: place.data.googleMapsUri ?? null,
    reviews: reviews.slice(0, 5),
  };
}
