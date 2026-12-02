import "server-only";
import type { SessionClient } from "@/lib/supabase/session";
import type { ReviewValues } from "@/lib/validation/forms";
import {
  MAX_FEATURED,
  type AdminReviewRow,
  type GoogleStatus,
  type ReviewFilters,
} from "@/lib/reviews";

export { MAX_FEATURED };
export type { AdminReviewRow, GoogleStatus, ReviewFilters };

// The Customer reviews tab (SPEC 26.6). Queries run as the signed-in member;
// the database refuses any change to a Google review's text (SPEC 26.3).

const COLUMNS =
  "id, source, author, author_photo_url, rating, body, source_label, review_date, created_at, reply_text, is_published, removed_at, featured_order";

type Row = {
  id: string;
  source: string;
  author: string;
  author_photo_url: string | null;
  rating: number | null;
  body: string;
  source_label: string | null;
  review_date: string | null;
  created_at: string;
  reply_text: string | null;
  is_published: boolean;
  removed_at: string | null;
  featured_order: number | null;
};

const toRow = (row: Row): AdminReviewRow => ({
  id: row.id,
  source: row.source === "google" ? "google" : "manual",
  author: row.author,
  photoUrl: row.author_photo_url,
  rating: row.rating,
  body: row.body,
  label: row.source_label,
  date: row.review_date ?? row.created_at.slice(0, 10),
  reply: row.reply_text,
  isPublished: row.is_published,
  removed: row.removed_at !== null,
  featuredOrder: row.featured_order,
});

export async function adminListReviews(
  supabase: SessionClient,
  dealerId: string,
  filters: ReviewFilters,
): Promise<AdminReviewRow[]> {
  let query = supabase
    .from("reviews")
    .select(COLUMNS)
    .eq("dealer_id", dealerId);
  if (filters.stars) query = query.eq("rating", filters.stars);
  if (filters.source) query = query.eq("source", filters.source);
  if (filters.status === "published") {
    query = query.eq("is_published", true).is("removed_at", null);
  } else if (filters.status === "hidden") {
    query = query.eq("is_published", false).is("removed_at", null);
  } else if (filters.status === "removed") {
    query = query.not("removed_at", "is", null);
  }
  const ascending = filters.sort === "oldest";
  const { data } = await query
    .order("review_date", { ascending, nullsFirst: false })
    .order("created_at", { ascending })
    .limit(1000);
  return (data ?? []).map(toRow);
}

// the featured reviews in their home page order
export async function adminListFeatured(
  supabase: SessionClient,
  dealerId: string,
): Promise<AdminReviewRow[]> {
  const { data } = await supabase
    .from("reviews")
    .select(COLUMNS)
    .eq("dealer_id", dealerId)
    .not("featured_order", "is", null)
    .order("featured_order");
  return (data ?? []).map(toRow);
}

// publishes or hides reviews; a review removed on Google stays hidden
export async function adminSetPublished(
  supabase: SessionClient,
  dealerId: string,
  ids: string[],
  published: boolean,
): Promise<number> {
  let query = supabase
    .from("reviews")
    .update(
      published
        ? { is_published: true }
        : { is_published: false, featured_order: null },
    )
    .eq("dealer_id", dealerId)
    .in("id", ids);
  if (published) query = query.is("removed_at", null);
  const { data } = await query.select("id");
  return data?.length ?? 0;
}

// the home page list, in this order; only published reviews, at most 6
export async function adminSetFeatured(
  supabase: SessionClient,
  dealerId: string,
  ids: string[],
): Promise<boolean> {
  const { data: published } = await supabase
    .from("reviews")
    .select("id")
    .eq("dealer_id", dealerId)
    .eq("is_published", true)
    .is("removed_at", null)
    .in("id", ids);
  const allowed = new Set((published ?? []).map((row) => row.id));
  if (ids.length > MAX_FEATURED || ids.some((id) => !allowed.has(id))) {
    return false;
  }
  const { error } = await supabase
    .from("reviews")
    .update({ featured_order: null })
    .eq("dealer_id", dealerId)
    .not("featured_order", "is", null);
  if (error) return false;
  for (const [at, id] of ids.entries()) {
    const { error: failed } = await supabase
      .from("reviews")
      .update({ featured_order: at + 1 })
      .eq("dealer_id", dealerId)
      .eq("id", id);
    if (failed) return false;
  }
  return true;
}

// adds a review by hand, or changes one; Google reviews cannot be changed
export async function adminSaveManualReview(
  supabase: SessionClient,
  dealerId: string,
  id: string | null,
  values: ReviewValues,
): Promise<boolean> {
  const columns = {
    author: values.author,
    rating: values.rating ?? null,
    body: values.body,
    source_label: values.source ?? null,
    review_date: values.reviewDate ?? null,
  };
  if (id) {
    const { data } = await supabase
      .from("reviews")
      .update(columns)
      .eq("dealer_id", dealerId)
      .eq("id", id)
      .eq("source", "manual")
      .select("id");
    return (data?.length ?? 0) === 1;
  }
  const { error } = await supabase.from("reviews").insert({
    ...columns,
    dealer_id: dealerId,
    source: "manual",
    is_published: true,
  });
  return !error;
}

export async function adminDeleteManualReview(
  supabase: SessionClient,
  dealerId: string,
  id: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("reviews")
    .delete()
    .eq("dealer_id", dealerId)
    .eq("id", id)
    .eq("source", "manual")
    .select("id");
  return (data?.length ?? 0) === 1;
}

export async function adminGoogleStatus(
  supabase: SessionClient,
  dealerId: string,
): Promise<GoogleStatus> {
  const { data } = await supabase
    .from("dealer_private")
    .select(
      "google_location, google_location_title, google_rating, google_review_count, google_synced_at, google_sync_error",
    )
    .eq("dealer_id", dealerId)
    .maybeSingle();
  return {
    connected: Boolean(data?.google_location),
    locationTitle: data?.google_location_title ?? null,
    rating: data?.google_rating ?? null,
    count: data?.google_review_count ?? null,
    syncedAt: data?.google_synced_at ?? null,
    error: data?.google_sync_error ?? null,
  };
}
