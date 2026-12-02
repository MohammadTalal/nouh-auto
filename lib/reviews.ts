// Shared by the Customer reviews tab and its queries (SPEC 26.6).

export const MAX_FEATURED = 6;

export type ReviewSource = "manual" | "google";

export type AdminReviewRow = {
  id: string;
  source: ReviewSource;
  author: string;
  photoUrl: string | null;
  rating: number | null;
  body: string;
  label: string | null;
  // "2026-11-30"; the review's own date, else the day it was added
  date: string;
  reply: string | null;
  isPublished: boolean;
  removed: boolean;
  featuredOrder: number | null;
};

export type ReviewFilters = {
  stars?: number;
  status?: "published" | "hidden" | "removed";
  source?: ReviewSource;
  sort?: "newest" | "oldest";
};

export type GoogleStatus = {
  connected: boolean;
  locationTitle: string | null;
  rating: number | null;
  count: number | null;
  syncedAt: string | null;
  error: string | null;
};
