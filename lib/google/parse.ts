// Reads Google's Business Profile answers (SPEC 26.1). Pure.
import { z } from "zod";

export type GoogleLocation = {
  account: string; // "accounts/123"
  location: string; // "locations/456"
  title: string;
  mapsUrl: string | null;
};

export type GoogleReview = {
  externalId: string;
  author: string;
  photoUrl: string | null;
  rating: number | null;
  body: string;
  // "2026-11-30"
  date: string;
  reply: string | null;
};

export type ReviewPage = {
  reviews: GoogleReview[];
  averageRating: number | null;
  total: number | null;
  nextPageToken: string;
};

const https = z
  .string()
  .refine((value) => value.startsWith("https://") && URL.canParse(value));

const locationSchema = z.object({
  name: z.string().regex(/^locations\/[\w-]+$/),
  title: z.string().max(200).optional(),
  metadata: z.object({ mapsUri: https.optional() }).optional(),
});

export function parseLocations(
  body: unknown,
  account: string,
): GoogleLocation[] {
  const list = z
    .object({ locations: z.array(z.unknown()).optional() })
    .safeParse(body);
  if (!list.success) return [];
  return (list.data.locations ?? []).flatMap((raw) => {
    const found = locationSchema.safeParse(raw);
    if (!found.success) return [];
    return [
      {
        account,
        location: found.data.name,
        title: found.data.title ?? found.data.name,
        mapsUrl: found.data.metadata?.mapsUri ?? null,
      },
    ];
  });
}

const STARS: Record<string, number> = {
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

const reviewSchema = z.object({
  reviewId: z.string().min(1).max(300),
  reviewer: z
    .object({
      displayName: z.string().max(200).optional(),
      profilePhotoUrl: https.optional(),
      isAnonymous: z.boolean().optional(),
    })
    .optional(),
  starRating: z.string().optional(),
  comment: z.string().optional(),
  createTime: z.iso.datetime({ offset: true }),
  reviewReply: z.object({ comment: z.string().optional() }).optional(),
});

// Google adds "(Translated by Google)" and the original after the reviewer's
// own words; the text is kept exactly as Google sends it (SPEC 26.2)
export function parseReviewPage(body: unknown): ReviewPage {
  const page = z
    .object({
      reviews: z.array(z.unknown()).optional(),
      averageRating: z.number().min(0).max(5).optional(),
      totalReviewCount: z.number().int().min(0).optional(),
      nextPageToken: z.string().optional(),
    })
    .safeParse(body);
  if (!page.success) throw new Error("unexpected answer");
  const reviews = (page.data.reviews ?? []).flatMap((raw) => {
    const found = reviewSchema.safeParse(raw);
    if (!found.success) return [];
    const review = found.data;
    const anonymous =
      review.reviewer?.isAnonymous === true || !review.reviewer?.displayName;
    return [
      {
        externalId: review.reviewId,
        author: anonymous ? "A Google user" : review.reviewer!.displayName!,
        photoUrl: anonymous ? null : (review.reviewer?.profilePhotoUrl ?? null),
        rating: STARS[review.starRating ?? ""] ?? null,
        body: review.comment ?? "",
        date: review.createTime.slice(0, 10),
        reply: review.reviewReply?.comment ?? null,
      },
    ];
  });
  return {
    reviews,
    averageRating: page.data.averageRating ?? null,
    total: page.data.totalReviewCount ?? null,
    nextPageToken: page.data.nextPageToken ?? "",
  };
}
